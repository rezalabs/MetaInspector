import { parse, HTMLElement } from "node-html-parser";
import { MetaTag, ScrapeResult, ImageInfo } from "./types";
import {
  FETCH_TIMEOUT_MS,
  MAX_FETCH_SIZE_BYTES,
  GOOGLEBOT_USER_AGENT,
  ACCEPT_HTML_HEADER,
  MAX_REDIRECTS,
} from "./constants";
import { assertPublicHost } from "./dns-guard";
import { extractDomain, isSafeUrl } from "./validators";

interface FetchResult {
  html: string;
  finalUrl: string;
}

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

function getMetaContent(
  root: HTMLElement,
  selectors: string[]
): string {
  for (const selector of selectors) {
    const el = root.querySelector(selector);
    if (el) {
      const content =
        el.getAttribute("content") ??
        el.getAttribute("value") ??
        "";
      if (content.trim()) return content.trim();
    }
  }
  return "";
}

function extractAllMetaTags(root: HTMLElement): MetaTag[] {
  const tags: MetaTag[] = [];
  const metaEls = root.querySelectorAll("meta");

  for (const el of metaEls) {
    const property = el.getAttribute("property") ?? "";
    const name = el.getAttribute("name") ?? "";
    const content = el.getAttribute("content") ?? "";
    const key = property || name;

    if (!key || !content) continue;

    let source: MetaTag["source"] = "meta";
    if (key.startsWith("og:")) source = "og";
    else if (key.startsWith("twitter:")) source = "twitter";

    tags.push({ property: key, content, source });
  }

  const linkEls = root.querySelectorAll(
    'link[rel="canonical"], link[rel="icon"], ' +
    'link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
  );
  for (const el of linkEls) {
    const rel = el.getAttribute("rel") ?? "";
    const href = el.getAttribute("href") ?? "";
    if (rel && href) {
      tags.push({
        property: `link:${rel}`,
        content: href,
        source: "link",
      });
    }
  }

  return tags;
}

function resolveUrl(
  relative: string,
  base: string
): string {
  if (!relative) return "";
  try {
    return new URL(relative, base).href;
  } catch {
    return relative;
  }
}

/** Parses a positive integer dimension, ignoring junk or absent values. */
function parseDimension(value: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? parsed
    : undefined;
}

function extractImage(
  root: HTMLElement,
  baseUrl: string
): ImageInfo | null {
  const url = getMetaContent(root, [
    'meta[property="og:image"]',
    'meta[property="og:image:url"]',
    'meta[property="og:image:secure_url"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
  ]);

  if (!url) return null;

  const resolvedUrl = resolveUrl(url, baseUrl);
  const width = getMetaContent(root, [
    'meta[property="og:image:width"]',
  ]);
  const height = getMetaContent(root, [
    'meta[property="og:image:height"]',
  ]);
  const alt = getMetaContent(root, [
    'meta[property="og:image:alt"]',
    'meta[name="twitter:image:alt"]',
  ]);
  const type = getMetaContent(root, [
    'meta[property="og:image:type"]',
  ]);

  return {
    url: resolvedUrl,
    width: parseDimension(width),
    height: parseDimension(height),
    alt: alt || undefined,
    type: type || undefined,
  };
}

function extractFavicon(
  root: HTMLElement,
  baseUrl: string
): string {
  const iconLink = root.querySelector(
    'link[rel="icon"], link[rel="shortcut icon"]'
  );
  if (iconLink) {
    const href = iconLink.getAttribute("href") ?? "";
    if (href) return resolveUrl(href, baseUrl);
  }
  return resolveUrl("/favicon.ico", baseUrl);
}

/** Maps a fetch failure to the message surfaced by the API. */
function toFetchError(err: unknown): Error {
  if (err instanceof Error && err.name === "AbortError") {
    return new Error(
      `Request timed out after ${FETCH_TIMEOUT_MS}ms`
    );
  }
  return new Error(
    `Failed to fetch URL: ${
      err instanceof Error ? err.message : "Unknown error"
    }`
  );
}

/**
 * Rejects a URL that names, or resolves to, a private or internal target.
 * The hop distinguishes the submitted URL from a redirect target in the
 * error message.
 */
async function assertFetchable(
  url: string,
  hop: number
): Promise<void> {
  if (!isSafeUrl(url)) {
    throw new Error(
      hop === 0
        ? "URL points to a private or internal address"
        : "Redirected to a private or internal address"
    );
  }
  await assertPublicHost(new URL(url).hostname);
}

/**
 * Fetches a URL and follows redirects manually, so every hop is validated
 * before any request is sent to it. Returns the final response and the
 * URL it came from.
 */
async function fetchFollowingRedirects(
  url: string,
  signal: AbortSignal
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = url;

  for (let hop = 0; ; hop++) {
    await assertFetchable(currentUrl, hop);

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        signal,
        headers: {
          "User-Agent": GOOGLEBOT_USER_AGENT,
          Accept: ACCEPT_HTML_HEADER,
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "manual",
      });
    } catch (err: unknown) {
      throw toFetchError(err);
    }

    if (!REDIRECT_STATUS_CODES.has(response.status)) {
      return { response, finalUrl: currentUrl };
    }

    const location = response.headers.get("location");
    if (!location) {
      throw new Error(
        `HTTP ${response.status}: redirect without a Location header`
      );
    }
    if (hop >= MAX_REDIRECTS) {
      throw new Error(
        `Too many redirects (more than ${MAX_REDIRECTS})`
      );
    }

    let next: URL;
    try {
      next = new URL(location, currentUrl);
    } catch {
      throw new Error("Redirected to an invalid URL");
    }
    if (next.protocol !== "http:" && next.protocol !== "https:") {
      throw new Error("Redirected to an unsupported protocol");
    }

    await response.body?.cancel().catch(() => undefined);
    currentUrl = next.href;
  }
}

/** Fetches HTML from a URL with timeout, SSRF protection, and size limits. */
async function fetchHtml(url: string): Promise<FetchResult> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    FETCH_TIMEOUT_MS
  );

  try {
    const { response, finalUrl: requestedUrl } =
      await fetchFollowingRedirects(url, controller.signal);

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}: ${response.statusText}`
      );
    }

    if (response.url && !isSafeUrl(response.url)) {
      throw new Error(
        "Redirected to a private or internal address"
      );
    }

    const contentType = (
      response.headers.get("content-type") ?? ""
    ).toLowerCase();
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml")
    ) {
      throw new Error(
        `Expected HTML content, got: ${contentType}`
      );
    }

    const contentLength = response.headers.get(
      "content-length"
    );
    if (
      contentLength &&
      parseInt(contentLength, 10) > MAX_FETCH_SIZE_BYTES
    ) {
      throw new Error(
        "Response too large (exceeds 5MB limit)"
      );
    }

    const html = await response.text();

    if (
      Buffer.byteLength(html, "utf-8") >
      MAX_FETCH_SIZE_BYTES
    ) {
      throw new Error(
        "Response too large (exceeds 5MB limit)"
      );
    }

    return { html, finalUrl: response.url || requestedUrl };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `Request timed out after ${FETCH_TIMEOUT_MS}ms`
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/** Parses HTML and extracts all metadata into a ScrapeResult. */
function parseMetadata(
  html: string,
  url: string,
  finalUrl: string
): ScrapeResult {
  const root = parse(html);
  const domain = extractDomain(finalUrl);

  const title =
    getMetaContent(root, [
      'meta[property="og:title"]',
      'meta[name="twitter:title"]',
    ]) ||
    root.querySelector("title")?.textContent?.trim() ||
    "";

  const description =
    getMetaContent(root, [
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
      'meta[name="description"]',
    ]) || "";

  const siteName =
    getMetaContent(root, [
      'meta[property="og:site_name"]',
    ]) || domain;

  const ogType =
    getMetaContent(root, [
      'meta[property="og:type"]',
    ]) || "website";

  const locale =
    getMetaContent(root, [
      'meta[property="og:locale"]',
    ]) ||
    root
      .querySelector("html")
      ?.getAttribute("lang") ||
    "";

  const twitterCard =
    getMetaContent(root, [
      'meta[name="twitter:card"]',
    ]) || "summary";

  const twitterSite =
    getMetaContent(root, [
      'meta[name="twitter:site"]',
    ]) || "";

  const twitterCreator =
    getMetaContent(root, [
      'meta[name="twitter:creator"]',
    ]) || "";

  const twitterTitle =
    getMetaContent(root, [
      'meta[name="twitter:title"]',
    ]) || title;

  const twitterDescription =
    getMetaContent(root, [
      'meta[name="twitter:description"]',
    ]) || description;

  const twitterImage =
    getMetaContent(root, [
      'meta[name="twitter:image"]',
      'meta[name="twitter:image:src"]',
    ]) || "";

  const themeColor =
    getMetaContent(root, [
      'meta[name="theme-color"]',
    ]) || "";

  const canonicalLink = root.querySelector(
    'link[rel="canonical"]'
  );
  const canonicalUrl = canonicalLink
    ? resolveUrl(
        canonicalLink.getAttribute("href") ?? "",
        finalUrl
      )
    : "";

  const author =
    getMetaContent(root, [
      'meta[name="author"]',
      'meta[property="article:author"]',
    ]) || "";

  const publishedTime =
    getMetaContent(root, [
      'meta[property="article:published_time"]',
      'meta[name="date"]',
    ]) || "";

  return {
    url,
    finalUrl,
    title,
    description,
    siteName,
    type: ogType,
    locale,
    image: extractImage(root, finalUrl),
    twitterCard,
    twitterSite,
    twitterCreator,
    twitterTitle,
    twitterDescription,
    twitterImage: twitterImage
      ? resolveUrl(twitterImage, finalUrl)
      : "",
    themeColor,
    favicon: extractFavicon(root, finalUrl),
    canonicalUrl,
    author,
    publishedTime,
    rawTags: extractAllMetaTags(root),
  };
}

export async function scrapeUrl(
  url: string
): Promise<ScrapeResult> {
  const { html, finalUrl } = await fetchHtml(url);
  return parseMetadata(html, url, finalUrl);
}
