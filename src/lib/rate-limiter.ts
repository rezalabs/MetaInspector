import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "./constants";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const CLEANUP_INTERVAL_MS = 5 * 60_000;

const requestCounts = new Map<string, RateLimitEntry>();
let lastCleanup = Date.now();

function pruneExpiredEntries(now: number): void {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) {
    return;
  }
  lastCleanup = now;
  requestCounts.forEach((entry, key) => {
    if (now > entry.resetAt) {
      requestCounts.delete(key);
    }
  });
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
}

export function checkRateLimit(ip: string): RateLimitResult {
  const now = Date.now();
  pruneExpiredEntries(now);

  const entry = requestCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + RATE_LIMIT_WINDOW_MS;
    requestCounts.set(ip, {
      count: 1,
      resetAt,
    });
    return {
      allowed: true,
      remaining: RATE_LIMIT_MAX_REQUESTS - 1,
      resetAt,
      limit: RATE_LIMIT_MAX_REQUESTS,
    };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      limit: RATE_LIMIT_MAX_REQUESTS,
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: RATE_LIMIT_MAX_REQUESTS - entry.count,
    resetAt: entry.resetAt,
    limit: RATE_LIMIT_MAX_REQUESTS,
  };
}

/**
 * Formats a retry delay in seconds into a human-readable message.
 */
export function formatRetryMessage(resetAt: number): string {
  const seconds = Math.ceil((resetAt - Date.now()) / 1000);
  if (seconds <= 0) return "Try again now.";
  if (seconds < 60) return `Rate limit exceeded. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
  const minutes = Math.ceil(seconds / 60);
  return `Rate limit exceeded. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
