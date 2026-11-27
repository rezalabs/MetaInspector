import { scrapeUrl } from "./scraper";
import {
  FETCH_TIMEOUT_MS,
  MAX_FETCH_SIZE_BYTES,
  MAX_REDIRECTS,
} from "./constants";
import { assertPublicHost } from "./dns-guard";

// DNS resolution is covered in dns-guard.test.ts; scraper tests must not
// depend on the network.
jest.mock("./dns-guard");
const mockedAssertPublicHost = jest.mocked(assertPublicHost);

// Helper to build minimal HTML for testing metadata extraction
function buildHtml(parts: {
  title?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageWidth?: string;
  ogImageHeight?: string;
  ogImageAlt?: string;
  ogImageType?: string;
  ogSiteName?: string;
  ogType?: string;
  ogLocale?: string;
  twitterCard?: string;
  twitterSite?: string;
  twitterCreator?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  description?: string;
  themeColor?: string;
  canonical?: string;
  author?: string;
  publishedTime?: string;
  favicon?: string;
  lang?: string;
  extraMeta?: string;
}): string {
  const meta: string[] = [];
  if (parts.ogTitle)
    meta.push(
      `<meta property="og:title" content="${parts.ogTitle}">`
    );
  if (parts.ogDescription)
    meta.push(
      `<meta property="og:description" content="${parts.ogDescription}">`
    );
  if (parts.ogImage)
    meta.push(
      `<meta property="og:image" content="${parts.ogImage}">`
    );
  if (parts.ogImageWidth)
    meta.push(
      `<meta property="og:image:width" content="${parts.ogImageWidth}">`
    );
  if (parts.ogImageHeight)
    meta.push(
      `<meta property="og:image:height" content="${parts.ogImageHeight}">`
    );
  if (parts.ogImageAlt)
    meta.push(
      `<meta property="og:image:alt" content="${parts.ogImageAlt}">`
    );
  if (parts.ogImageType)
    meta.push(
      `<meta property="og:image:type" content="${parts.ogImageType}">`
    );
  if (parts.ogSiteName)
    meta.push(
      `<meta property="og:site_name" content="${parts.ogSiteName}">`
    );
  if (parts.ogType)
    meta.push(
      `<meta property="og:type" content="${parts.ogType}">`
    );
  if (parts.ogLocale)
    meta.push(
      `<meta property="og:locale" content="${parts.ogLocale}">`
    );
  if (parts.twitterCard)
    meta.push(
      `<meta name="twitter:card" content="${parts.twitterCard}">`
    );
  if (parts.twitterSite)
    meta.push(
      `<meta name="twitter:site" content="${parts.twitterSite}">`
    );
  if (parts.twitterCreator)
    meta.push(
      `<meta name="twitter:creator" content="${parts.twitterCreator}">`
    );
  if (parts.twitterTitle)
    meta.push(
      `<meta name="twitter:title" content="${parts.twitterTitle}">`
    );
  if (parts.twitterDescription)
    meta.push(
      `<meta name="twitter:description" content="${parts.twitterDescription}">`
    );
  if (parts.twitterImage)
    meta.push(
      `<meta name="twitter:image" content="${parts.twitterImage}">`
    );
  if (parts.description)
    meta.push(
      `<meta name="description" content="${parts.description}">`
    );
  if (parts.themeColor)
    meta.push(
      `<meta name="theme-color" content="${parts.themeColor}">`
    );
  if (parts.author)
    meta.push(
      `<meta name="author" content="${parts.author}">`
    );
  if (parts.publishedTime)
    meta.push(
      `<meta property="article:published_time" content="${parts.publishedTime}">`
    );
  if (parts.extraMeta) meta.push(parts.extraMeta);

  const links: string[] = [];
  if (parts.canonical)
    links.push(
      `<link rel="canonical" href="${parts.canonical}">`
    );
  if (parts.favicon)
    links.push(`<link rel="icon" href="${parts.favicon}">`);

  const lang = parts.lang ? ` lang="${parts.lang}"` : "";

  return `<!DOCTYPE html>
<html${lang}>
<head>
  ${meta.join("\n  ")}
  ${links.join("\n  ")}
  ${parts.title ? `<title>${parts.title}</title>` : ""}
</head>
<body></body>
</html>`;
}

// Mock global fetch
const originalFetch = global.fetch;

function mockFetch(
  html: string,
  options: {
    status?: number;
    statusText?: string;
    contentType?: string;
    url?: string;
    contentLength?: string;
  } = {}
): void {
  const {
    status = 200,
    statusText = "OK",
    contentType = "text/html; charset=utf-8",
    url = "",
    contentLength,
  } = options;

  const headers = new Map<string, string>();
  headers.set("content-type", contentType);
  if (contentLength) headers.set("content-length", contentLength);

  global.fetch = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText,
    url: url || undefined,
    headers: { get: (key: string) => headers.get(key) ?? null },
    text: () => Promise.resolve(html),
  });
}

function mockFetchError(error: Error): void {
  global.fetch = jest.fn().mockRejectedValue(error);
}

afterEach(() => {
  global.fetch = originalFetch;
  jest.useRealTimers();
});

describe("scrapeUrl", () => {
  describe("metadata extraction from well-formed HTML", () => {
    it("extracts Open Graph title, description, and site name", async () => {
      const html = buildHtml({
        ogTitle: "OG Title",
        ogDescription: "OG Description",
        ogSiteName: "MySite",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("OG Title");
      expect(result.description).toBe("OG Description");
      expect(result.siteName).toBe("MySite");
    });

    it("falls back to <title> tag when og:title is absent", async () => {
      const html = buildHtml({
        title: "Page Title",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("Page Title");
    });

    it("falls back to meta description when og:description is absent", async () => {
      const html = buildHtml({
        description: "Meta description text",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.description).toBe("Meta description text");
    });

    it("extracts og:type defaulting to website when absent", async () => {
      const html = buildHtml({});
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.type).toBe("website");
    });

    it("extracts explicit og:type when present", async () => {
      const html = buildHtml({ ogType: "article" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.type).toBe("article");
    });

    it("extracts og:locale when present", async () => {
      const html = buildHtml({ ogLocale: "en_US" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.locale).toBe("en_US");
    });

    it("falls back to html lang attribute for locale", async () => {
      const html = buildHtml({ lang: "fr" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.locale).toBe("fr");
    });
  });

  describe("image extraction", () => {
    it("extracts og:image with dimensions and alt text", async () => {
      const html = buildHtml({
        ogImage: "https://example.com/img.jpg",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        ogImageAlt: "Hero image",
        ogImageType: "image/jpeg",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.image).not.toBeNull();
      expect(result.image!.url).toBe(
        "https://example.com/img.jpg"
      );
      expect(result.image!.width).toBe(1200);
      expect(result.image!.height).toBe(630);
      expect(result.image!.alt).toBe("Hero image");
      expect(result.image!.type).toBe("image/jpeg");
    });

    it("ignores non-numeric image dimensions", async () => {
      const html = buildHtml({
        ogImage: "https://example.com/img.jpg",
        ogImageWidth: "wide",
        ogImageHeight: "630px",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.image!.width).toBeUndefined();
      expect(result.image!.height).toBeUndefined();
    });

    it("resolves relative og:image URL against base URL", async () => {
      const html = buildHtml({ ogImage: "/images/hero.png" });
      mockFetch(html, {
        url: "https://example.com/page",
      });

      const result = await scrapeUrl(
        "https://example.com/page"
      );

      expect(result.image!.url).toBe(
        "https://example.com/images/hero.png"
      );
    });

    it("returns null image when no og:image is present", async () => {
      const html = buildHtml({});
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.image).toBeNull();
    });

    it("extracts image from twitter:image when og:image is absent", async () => {
      const html = buildHtml({
        twitterImage: "https://example.com/tw.jpg",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.image).not.toBeNull();
      expect(result.image!.url).toBe(
        "https://example.com/tw.jpg"
      );
    });
  });

  describe("Twitter Card extraction", () => {
    it("extracts all Twitter Card fields", async () => {
      const html = buildHtml({
        twitterCard: "summary_large_image",
        twitterSite: "@example",
        twitterCreator: "@author",
        twitterTitle: "TW Title",
        twitterDescription: "TW Desc",
        twitterImage: "https://example.com/tw.jpg",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.twitterCard).toBe("summary_large_image");
      expect(result.twitterSite).toBe("@example");
      expect(result.twitterCreator).toBe("@author");
      expect(result.twitterTitle).toBe("TW Title");
      expect(result.twitterDescription).toBe("TW Desc");
      expect(result.twitterImage).toBe(
        "https://example.com/tw.jpg"
      );
    });

    it("defaults twitter:card to summary when absent", async () => {
      const html = buildHtml({});
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.twitterCard).toBe("summary");
    });

    it("falls back twitterTitle to og:title", async () => {
      const html = buildHtml({ ogTitle: "OG Title" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.twitterTitle).toBe("OG Title");
    });
  });

  describe("favicon extraction", () => {
    it("extracts explicit favicon link", async () => {
      const html = buildHtml({
        favicon: "/custom-icon.png",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.favicon).toBe(
        "https://example.com/custom-icon.png"
      );
    });

    it("falls back to /favicon.ico when no icon link exists", async () => {
      const html = buildHtml({});
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.favicon).toBe(
        "https://example.com/favicon.ico"
      );
    });
  });

  describe("canonical URL and author fields", () => {
    it("extracts canonical URL", async () => {
      const html = buildHtml({
        canonical: "https://example.com/canonical-page",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.canonicalUrl).toBe(
        "https://example.com/canonical-page"
      );
    });

    it("extracts author meta tag", async () => {
      const html = buildHtml({ author: "Jane Doe" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.author).toBe("Jane Doe");
    });

    it("extracts article:published_time", async () => {
      const html = buildHtml({
        publishedTime: "2024-01-15T12:00:00Z",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.publishedTime).toBe(
        "2024-01-15T12:00:00Z"
      );
    });

    it("extracts theme-color meta tag", async () => {
      const html = buildHtml({ themeColor: "#ff5500" });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.themeColor).toBe("#ff5500");
    });
  });

  describe("rawTags collection", () => {
    it("collects all meta tags with property or name attributes", async () => {
      const html = buildHtml({
        ogTitle: "OG Title",
        description: "A description",
        twitterCard: "summary",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.rawTags.length).toBeGreaterThanOrEqual(3);

      const ogTag = result.rawTags.find(
        (t) => t.property === "og:title"
      );
      expect(ogTag).toEqual({
        property: "og:title",
        content: "OG Title",
        source: "og",
      });

      const descTag = result.rawTags.find(
        (t) => t.property === "description"
      );
      expect(descTag).toEqual({
        property: "description",
        content: "A description",
        source: "meta",
      });

      const twTag = result.rawTags.find(
        (t) => t.property === "twitter:card"
      );
      expect(twTag).toEqual({
        property: "twitter:card",
        content: "summary",
        source: "twitter",
      });
    });

    it("includes link elements (canonical, icon) in rawTags", async () => {
      const html = buildHtml({
        canonical: "https://example.com/page",
        favicon: "/icon.png",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      const canonicalTag = result.rawTags.find(
        (t) => t.property === "link:canonical"
      );
      expect(canonicalTag).toEqual({
        property: "link:canonical",
        content: "https://example.com/page",
        source: "link",
      });
    });
  });

  describe("URL tracking", () => {
    it("preserves the original URL in the result", async () => {
      const html = buildHtml({});
      mockFetch(html, {
        url: "https://example.com/redirected",
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.url).toBe("https://example.com");
      expect(result.finalUrl).toBe(
        "https://example.com/redirected"
      );
    });

    it("extracts domain from finalUrl for siteName fallback", async () => {
      const html = buildHtml({});
      mockFetch(html, {
        url: "https://www.example.com/page",
      });

      const result = await scrapeUrl(
        "https://www.example.com/page"
      );

      expect(result.siteName).toBe("example.com");
    });
  });

  describe("error handling: HTTP errors", () => {
    it("throws on non-200 HTTP status", async () => {
      mockFetch("", { status: 404, statusText: "Not Found" });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("HTTP 404: Not Found");
    });

    it("throws on 500 server error", async () => {
      mockFetch("", {
        status: 500,
        statusText: "Internal Server Error",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("HTTP 500");
    });
  });

  describe("error handling: SSRF redirect protection", () => {
    it("throws when redirected to a private address", async () => {
      mockFetch("", {
        status: 200,
        contentType: "text/html",
        url: "http://192.168.1.1/admin",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow(
        "Redirected to a private or internal address"
      );
    });

    it("throws when redirected to localhost", async () => {
      mockFetch("", {
        status: 200,
        contentType: "text/html",
        url: "http://localhost/secret",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow(
        "Redirected to a private or internal address"
      );
    });
  });

  describe("error handling: content type validation", () => {
    it("throws when content-type is not HTML", async () => {
      mockFetch("{}", {
        url: "https://example.com",
        contentType: "application/json",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Expected HTML content, got:");
    });

    it("accepts application/xhtml+xml content type", async () => {
      const html = buildHtml({ title: "XHTML Page" });
      mockFetch(html, {
        url: "https://example.com",
        contentType: "application/xhtml+xml",
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("XHTML Page");
    });

    it("accepts a case-insensitive content-type header value", async () => {
      const html = buildHtml({ title: "Cased Content Type" });
      mockFetch(html, {
        url: "https://example.com",
        contentType: "Text/HTML; charset=UTF-8",
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("Cased Content Type");
    });
  });

  describe("error handling: response size limits", () => {
    it("throws when content-length exceeds MAX_FETCH_SIZE_BYTES", async () => {
      mockFetch("", {
        url: "https://example.com",
        contentType: "text/html",
        contentLength: String(MAX_FETCH_SIZE_BYTES + 1),
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Response too large");
    });

    it("throws when actual body exceeds MAX_FETCH_SIZE_BYTES", async () => {
      const oversizedHtml = "x".repeat(
        MAX_FETCH_SIZE_BYTES + 1
      );
      mockFetch(oversizedHtml, {
        url: "https://example.com",
        contentType: "text/html",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Response too large");
    });

    it("throws when a multi-byte body exceeds the byte limit despite a smaller character count", async () => {
      const multibyte = "€".repeat(
        Math.floor(MAX_FETCH_SIZE_BYTES / 3) + 1
      );
      expect(multibyte.length).toBeLessThanOrEqual(
        MAX_FETCH_SIZE_BYTES
      );
      expect(
        Buffer.byteLength(multibyte, "utf-8")
      ).toBeGreaterThan(MAX_FETCH_SIZE_BYTES);

      mockFetch(multibyte, {
        url: "https://example.com",
        contentType: "text/html",
      });

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Response too large");
    });
  });

  describe("error handling: network failures", () => {
    it("throws descriptive error on network failure", async () => {
      mockFetchError(new Error("ECONNREFUSED"));

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Failed to fetch URL: ECONNREFUSED");
    });

    it("throws timeout error when request is aborted", async () => {
      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      mockFetchError(abortError);

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow(
        `Request timed out after ${FETCH_TIMEOUT_MS}ms`
      );
    });

    it("applies the timeout while reading the response body", async () => {
      jest.useFakeTimers();

      global.fetch = jest
        .fn()
        .mockImplementation(
          (
            _url: string,
            init: { signal: AbortSignal }
          ) =>
            Promise.resolve({
              ok: true,
              status: 200,
              statusText: "OK",
              url: "https://example.com",
              headers: { get: () => "text/html" },
              text: () =>
                new Promise<string>((_resolve, reject) => {
                  init.signal.addEventListener(
                    "abort",
                    () => {
                      const abortError = new Error(
                        "The operation was aborted"
                      );
                      abortError.name = "AbortError";
                      reject(abortError);
                    }
                  );
                }),
            })
        );

      const pending = scrapeUrl("https://example.com");
      const rejection = expect(pending).rejects.toThrow(
        `Request timed out after ${FETCH_TIMEOUT_MS}ms`
      );
      await jest.advanceTimersByTimeAsync(
        FETCH_TIMEOUT_MS + 1
      );

      await rejection;
    });
  });

  describe("redirect handling", () => {
    interface HopResponse {
      status: number;
      location?: string;
      html?: string;
    }

    function mockFetchSequence(hops: HopResponse[]): jest.Mock {
      const fetchMock = jest.fn();
      for (const hop of hops) {
        const headers = new Map<string, string>();
        headers.set("content-type", "text/html");
        if (hop.location) headers.set("location", hop.location);
        fetchMock.mockResolvedValueOnce({
          ok: hop.status >= 200 && hop.status < 300,
          status: hop.status,
          statusText: "",
          url: undefined,
          headers: { get: (key: string) => headers.get(key) ?? null },
          text: () => Promise.resolve(hop.html ?? ""),
        });
      }
      global.fetch = fetchMock;
      return fetchMock;
    }

    it("follows a redirect manually and reports the final URL", async () => {
      const fetchMock = mockFetchSequence([
        { status: 301, location: "https://example.org/landing" },
        { status: 200, html: buildHtml({ title: "Landing" }) },
      ]);

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("Landing");
      expect(result.url).toBe("https://example.com");
      expect(result.finalUrl).toBe("https://example.org/landing");
      expect(fetchMock).toHaveBeenCalledTimes(2);
      for (const call of fetchMock.mock.calls) {
        expect(call[1].redirect).toBe("manual");
      }
    });

    it("resolves a relative Location header against the current URL", async () => {
      const fetchMock = mockFetchSequence([
        { status: 302, location: "/moved/here" },
        { status: 200, html: buildHtml({ title: "Moved" }) },
      ]);

      const result = await scrapeUrl("https://example.com/start");

      expect(fetchMock.mock.calls[1][0]).toBe(
        "https://example.com/moved/here"
      );
      expect(result.finalUrl).toBe("https://example.com/moved/here");
    });

    it("validates the DNS answer of every hop before requesting it", async () => {
      mockFetchSequence([
        { status: 302, location: "https://example.org/next" },
        { status: 200, html: buildHtml({}) },
      ]);

      await scrapeUrl("https://example.com");

      expect(mockedAssertPublicHost.mock.calls).toEqual([
        ["example.com"],
        ["example.org"],
      ]);
    });

    it("never requests a redirect target that is a private address", async () => {
      const fetchMock = mockFetchSequence([
        {
          status: 302,
          location: "http://169.254.169.254/latest/meta-data",
        },
      ]);

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Redirected to a private or internal address");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("never requests a redirect target whose DNS answer is private", async () => {
      const fetchMock = mockFetchSequence([
        { status: 302, location: "https://rebind.example.net/" },
      ]);
      mockedAssertPublicHost
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(
          new Error("URL resolves to a private or internal address")
        );

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("URL resolves to a private or internal address");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("never requests a submitted URL whose DNS answer is private", async () => {
      const fetchMock = mockFetchSequence([]);
      mockedAssertPublicHost.mockRejectedValueOnce(
        new Error("URL resolves to a private or internal address")
      );

      await expect(
        scrapeUrl("https://internal-alias.example.com")
      ).rejects.toThrow("URL resolves to a private or internal address");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects a submitted URL that is a private address without any request", async () => {
      const fetchMock = mockFetchSequence([]);

      await expect(scrapeUrl("http://127.0.0.1")).rejects.toThrow(
        "URL points to a private or internal address"
      );
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("stops after MAX_REDIRECTS redirects", async () => {
      const hops: HopResponse[] = Array.from(
        { length: MAX_REDIRECTS + 1 },
        (_, index) => ({
          status: 302,
          location: `https://example.com/hop-${index + 1}`,
        })
      );
      const fetchMock = mockFetchSequence(hops);

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Too many redirects");
      expect(fetchMock).toHaveBeenCalledTimes(MAX_REDIRECTS + 1);
    });

    it("rejects a redirect without a Location header", async () => {
      mockFetchSequence([{ status: 302 }]);

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("redirect without a Location header");
    });

    it("rejects a redirect to a non-HTTP protocol", async () => {
      const fetchMock = mockFetchSequence([
        { status: 302, location: "ftp://example.com/file" },
      ]);

      await expect(
        scrapeUrl("https://example.com")
      ).rejects.toThrow("Redirected to an unsupported protocol");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("edge cases: minimal and empty HTML", () => {
    it("handles completely empty HTML document", async () => {
      mockFetch("<html><head></head><body></body></html>", {
        url: "https://example.com",
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("");
      expect(result.description).toBe("");
      expect(result.image).toBeNull();
      expect(result.rawTags).toEqual([]);
    });

    it("handles HTML with only whitespace in meta content", async () => {
      const html =
        '<html><head><meta property="og:title" content="   "></head><body></body></html>';
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      // Whitespace-only content is treated as empty
      expect(result.title).toBe("");
    });

    it("handles HTML without a <head> section", async () => {
      mockFetch("<html><body><p>Hello</p></body></html>", {
        url: "https://example.com",
      });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("");
      expect(result.rawTags).toEqual([]);
    });
  });

  describe("edge cases: special characters in metadata", () => {
    it("preserves HTML entities in title", async () => {
      const html = buildHtml({
        ogTitle: "Tom &amp; Jerry",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      // node-html-parser may or may not decode entities
      expect(result.title).toContain("Tom");
      expect(result.title).toContain("Jerry");
    });

    it("handles unicode in metadata", async () => {
      const html = buildHtml({
        ogTitle: "日本語タイトル",
        ogDescription: "Ünïcödé description",
      });
      mockFetch(html, { url: "https://example.com" });

      const result = await scrapeUrl("https://example.com");

      expect(result.title).toBe("日本語タイトル");
      expect(result.description).toBe(
        "Ünïcödé description"
      );
    });
  });
});
