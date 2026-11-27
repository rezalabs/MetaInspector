import { checkRateLimit } from "./rate-limiter";
import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "./constants";

/**
 * The rate-limiter module uses module-level mutable state
 * (a Map and lastCleanup timestamp). We mock Date.now()
 * to control time deterministically.
 *
 * IMPORTANT: Because the module caches state across tests,
 * we advance time by a full window between test groups to
 * ensure isolation.
 */

let mockNow: number;

beforeEach(() => {
  jest.spyOn(Date, "now").mockImplementation(() => mockNow);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("checkRateLimit", () => {
  describe("allows requests within the limit", () => {
    it("allows the first request from a new IP", () => {
      mockNow = 1_000_000;
      const result = checkRateLimit("1.1.1.1");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(RATE_LIMIT_MAX_REQUESTS - 1);
      expect(result.limit).toBe(RATE_LIMIT_MAX_REQUESTS);
    });

    it("allows requests up to the maximum limit", () => {
      mockNow = 2_000_000;
      const ip = "2.2.2.2";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        expect(checkRateLimit(ip).allowed).toBe(true);
      }
    });

    it("tracks different IPs independently", () => {
      mockNow = 3_000_000;
      expect(checkRateLimit("3.3.3.3").allowed).toBe(true);
      expect(checkRateLimit("4.4.4.4").allowed).toBe(true);
    });
  });

  describe("blocks requests exceeding the limit", () => {
    it("blocks the request immediately after max is reached", () => {
      mockNow = 4_000_000;
      const ip = "5.5.5.5";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }
      expect(checkRateLimit(ip).allowed).toBe(false);
      expect(checkRateLimit(ip).remaining).toBe(0);
    });

    it("continues blocking subsequent requests within the window", () => {
      mockNow = 5_000_000;
      const ip = "6.6.6.6";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }
      expect(checkRateLimit(ip).allowed).toBe(false);
      expect(checkRateLimit(ip).allowed).toBe(false);
      expect(checkRateLimit(ip).allowed).toBe(false);
    });

    it("does not affect other IPs when one IP is rate-limited", () => {
      mockNow = 6_000_000;
      const limitedIp = "7.7.7.7";
      const freshIp = "8.8.8.8";

      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(limitedIp);
      }
      expect(checkRateLimit(limitedIp).allowed).toBe(false);
      expect(checkRateLimit(freshIp).allowed).toBe(true);
    });
  });

  describe("window expiry resets the counter", () => {
    it("allows requests again after the rate-limit window expires", () => {
      mockNow = 7_000_000;
      const ip = "9.9.9.9";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }
      expect(checkRateLimit(ip).allowed).toBe(false);

      // Advance past the window
      mockNow += RATE_LIMIT_WINDOW_MS + 1;
      expect(checkRateLimit(ip).allowed).toBe(true);
    });

    it("starts a fresh counter after window expiry", () => {
      mockNow = 8_000_000;
      const ip = "10.10.10.10";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }

      // Advance past the window
      mockNow += RATE_LIMIT_WINDOW_MS + 1;

      // Should get a full window of requests again
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        expect(checkRateLimit(ip).allowed).toBe(true);
      }
      expect(checkRateLimit(ip).allowed).toBe(false);
    });
  });

  describe("boundary: exact limit count", () => {
    it("allows exactly RATE_LIMIT_MAX_REQUESTS and blocks the next", () => {
      mockNow = 9_000_000;
      const ip = "11.11.11.11";
      let allowed = 0;
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS + 5; i++) {
        if (checkRateLimit(ip).allowed) allowed++;
      }
      expect(allowed).toBe(RATE_LIMIT_MAX_REQUESTS);
    });
  });

  describe("boundary: exact window edge", () => {
    it("blocks when time equals exactly resetAt", () => {
      mockNow = 10_000_000;
      const ip = "12.12.12.12";
      checkRateLimit(ip);

      // Fill up to max
      for (let i = 1; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }

      // Advance to exactly the window boundary
      mockNow = 10_000_000 + RATE_LIMIT_WINDOW_MS;
      // At exactly resetAt, the entry is NOT expired (now > entry.resetAt is false)
      expect(checkRateLimit(ip).allowed).toBe(false);
    });

    it("allows when time is one ms past resetAt", () => {
      mockNow = 11_000_000;
      const ip = "13.13.13.13";
      for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
        checkRateLimit(ip);
      }

      // One ms past the window
      mockNow = 11_000_000 + RATE_LIMIT_WINDOW_MS + 1;
      expect(checkRateLimit(ip).allowed).toBe(true);
    });
  });

  describe("edge case: empty and unusual IPs", () => {
    it("handles empty string as IP", () => {
      mockNow = 12_000_000;
      expect(checkRateLimit("").allowed).toBe(true);
    });

    it("handles IPv6 address format", () => {
      mockNow = 13_000_000;
      expect(checkRateLimit("::1").allowed).toBe(true);
    });

    it("handles 'unknown' IP string", () => {
      mockNow = 14_000_000;
      expect(checkRateLimit("unknown").allowed).toBe(true);
    });
  });
});
