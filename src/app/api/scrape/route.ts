import { NextRequest, NextResponse } from "next/server";
import { scrapeUrl } from "@/lib/scraper";
import {
  isValidUrl,
  normalizeUrl,
  isSafeUrl,
} from "@/lib/validators";
import { ScrapeResponse, ScrapeResult } from "@/lib/types";
import {
  checkRateLimit,
  formatRetryMessage,
} from "@/lib/rate-limiter";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=()",
} as const;

function extractClientIp(request: NextRequest): string {
  const forwarded =
    request.headers.get("x-forwarded-for") ?? "";
  if (forwarded) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip")?.trim() ?? "unknown"
  );
}

function errorResponse(
  error: string,
  status: number
): NextResponse<ScrapeResponse> {
  return NextResponse.json(
    {
      success: false,
      data: null,
      error,
      scrapedAt: new Date().toISOString(),
    },
    { status, headers: SECURITY_HEADERS }
  );
}

function successResponse(
  data: ScrapeResult
): NextResponse<ScrapeResponse> {
  return NextResponse.json(
    {
      success: true,
      data,
      error: null,
      scrapedAt: new Date().toISOString(),
    },
    { headers: SECURITY_HEADERS }
  );
}

/**
 * Reads the url field from an untrusted parsed JSON value. Returns an
 * empty string when the body is not an object or the field is not a
 * string, so malformed payloads flow into normal URL validation instead
 * of throwing on a property access.
 */
function extractUrlFromBody(body: unknown): string {
  if (
    typeof body === "object" &&
    body !== null &&
    typeof (body as { url?: unknown }).url === "string"
  ) {
    return (body as { url: string }).url.trim();
  }
  return "";
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<ScrapeResponse>> {
  const ip = extractClientIp(request);

  const rateLimit = checkRateLimit(ip);
  if (!rateLimit.allowed) {
    return errorResponse(formatRetryMessage(rateLimit.resetAt), 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(
      'Invalid JSON body. Send { "url": "..." }',
      400
    );
  }

  const rawUrl = extractUrlFromBody(body);
  const normalizedUrl = normalizeUrl(rawUrl);

  if (!isValidUrl(normalizedUrl)) {
    return errorResponse(
      "Invalid URL. Provide a valid http or https URL.",
      400
    );
  }

  if (!isSafeUrl(normalizedUrl)) {
    return errorResponse(
      "URL points to a private or internal address " +
      "and cannot be scraped.",
      400
    );
  }

  try {
    const result = await scrapeUrl(normalizedUrl);
    return successResponse(result);
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "An unexpected error occurred";
    return errorResponse(message, 502);
  }
}
