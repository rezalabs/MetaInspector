import {
  MAX_FETCH_SIZE_BYTES,
  FETCH_TIMEOUT_MS,
  MAX_URL_LENGTH,
  MAX_REDIRECTS,
  GOOGLEBOT_USER_AGENT,
  ACCEPT_HTML_HEADER,
  CLIPBOARD_FEEDBACK_MS,
  API_SCRAPE_ENDPOINT,
  PLATFORM_TABS,
  TAG_SOURCE_LABELS,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
} from "./constants";

describe("constants", () => {
  describe("fetch configuration", () => {
    it("MAX_FETCH_SIZE_BYTES is exactly 5MB", () => {
      expect(MAX_FETCH_SIZE_BYTES).toBe(5 * 1024 * 1024);
    });

    it("FETCH_TIMEOUT_MS is 15 seconds", () => {
      expect(FETCH_TIMEOUT_MS).toBe(15_000);
    });

    it("MAX_URL_LENGTH is 2048", () => {
      expect(MAX_URL_LENGTH).toBe(2048);
    });

    it("MAX_REDIRECTS is a positive integer", () => {
      expect(MAX_REDIRECTS).toBeGreaterThan(0);
      expect(Number.isInteger(MAX_REDIRECTS)).toBe(true);
    });
  });

  describe("headers", () => {
    it("GOOGLEBOT_USER_AGENT contains Googlebot identifier", () => {
      expect(GOOGLEBOT_USER_AGENT).toContain("Googlebot");
    });

    it("ACCEPT_HTML_HEADER includes text/html", () => {
      expect(ACCEPT_HTML_HEADER).toContain("text/html");
    });

    it("ACCEPT_HTML_HEADER includes application/xhtml+xml", () => {
      expect(ACCEPT_HTML_HEADER).toContain(
        "application/xhtml+xml"
      );
    });
  });

  describe("UI constants", () => {
    it("CLIPBOARD_FEEDBACK_MS is a positive number", () => {
      expect(CLIPBOARD_FEEDBACK_MS).toBeGreaterThan(0);
    });

    it("API_SCRAPE_ENDPOINT starts with /api/", () => {
      expect(API_SCRAPE_ENDPOINT).toBe("/api/scrape");
    });
  });

  describe("PLATFORM_TABS", () => {
    it("contains exactly 5 platform entries", () => {
      expect(PLATFORM_TABS).toHaveLength(5);
    });

    it("contains facebook, twitter, linkedin, discord, slack", () => {
      const ids = PLATFORM_TABS.map((t) => t.id);
      expect(ids).toEqual([
        "facebook",
        "twitter",
        "linkedin",
        "discord",
        "slack",
      ]);
    });

    it("each tab has both an id and a label", () => {
      for (const tab of PLATFORM_TABS) {
        expect(typeof tab.id).toBe("string");
        expect(tab.id.length).toBeGreaterThan(0);
        expect(typeof tab.label).toBe("string");
        expect(tab.label.length).toBeGreaterThan(0);
      }
    });
  });

  describe("TAG_SOURCE_LABELS", () => {
    it("maps og to Open Graph", () => {
      expect(TAG_SOURCE_LABELS["og"]).toBe("Open Graph");
    });

    it("maps twitter to Twitter Card", () => {
      expect(TAG_SOURCE_LABELS["twitter"]).toBe(
        "Twitter Card"
      );
    });

    it("maps meta to HTML Meta", () => {
      expect(TAG_SOURCE_LABELS["meta"]).toBe("HTML Meta");
    });

    it("maps link to Link Element", () => {
      expect(TAG_SOURCE_LABELS["link"]).toBe("Link Element");
    });

    it("covers exactly 4 source types", () => {
      expect(Object.keys(TAG_SOURCE_LABELS)).toHaveLength(4);
    });
  });

  describe("rate limiting", () => {
    it("RATE_LIMIT_WINDOW_MS is 60 seconds", () => {
      expect(RATE_LIMIT_WINDOW_MS).toBe(60_000);
    });

    it("RATE_LIMIT_MAX_REQUESTS is a positive integer", () => {
      expect(RATE_LIMIT_MAX_REQUESTS).toBeGreaterThan(0);
      expect(Number.isInteger(RATE_LIMIT_MAX_REQUESTS)).toBe(
        true
      );
    });
  });
});
