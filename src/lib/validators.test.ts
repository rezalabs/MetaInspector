import {
  isValidUrl,
  normalizeUrl,
  extractDomain,
  isSafeUrl,
  isSafeAddress,
  isRedirected,
  sanitizeHexColor,
} from "./validators";
import { MAX_URL_LENGTH } from "./constants";

describe("isValidUrl", () => {
  describe("returns true for valid URLs", () => {
    it("accepts a standard https URL", () => {
      expect(isValidUrl("https://example.com")).toBe(true);
    });

    it("accepts a standard http URL", () => {
      expect(isValidUrl("http://example.com")).toBe(true);
    });

    it("accepts a URL with path, query, and fragment", () => {
      expect(
        isValidUrl("https://example.com/path?q=1#section")
      ).toBe(true);
    });

    it("accepts a URL with a port number", () => {
      expect(isValidUrl("https://example.com:8080")).toBe(true);
    });

    it("accepts a URL with subdomain", () => {
      expect(isValidUrl("https://www.sub.example.com")).toBe(
        true
      );
    });

    it("accepts a URL with IP address", () => {
      expect(isValidUrl("http://93.184.216.34")).toBe(true);
    });

    it("accepts a URL with encoded characters", () => {
      expect(
        isValidUrl("https://example.com/path%20with%20spaces")
      ).toBe(true);
    });
  });

  describe("returns false for invalid URLs", () => {
    it("rejects empty string", () => {
      expect(isValidUrl("")).toBe(false);
    });

    it("rejects bare domain without protocol", () => {
      expect(isValidUrl("example.com")).toBe(false);
    });

    it("rejects ftp protocol", () => {
      expect(isValidUrl("ftp://example.com")).toBe(false);
    });

    it("rejects file protocol", () => {
      expect(isValidUrl("file:///etc/passwd")).toBe(false);
    });

    it("rejects javascript protocol", () => {
      expect(isValidUrl("javascript:alert(1)")).toBe(false);
    });

    it("rejects data URI", () => {
      expect(isValidUrl("data:text/html,<h1>hi</h1>")).toBe(
        false
      );
    });

    it("rejects completely invalid string", () => {
      expect(isValidUrl("not a url at all")).toBe(false);
    });

    it("rejects null-like inputs cast to string", () => {
      expect(isValidUrl(null as unknown as string)).toBe(false);
    });

    it("rejects undefined cast to string", () => {
      expect(isValidUrl(undefined as unknown as string)).toBe(
        false
      );
    });
  });

  describe("boundary: URL length", () => {
    it("rejects URL exceeding MAX_URL_LENGTH", () => {
      const longPath = "a".repeat(MAX_URL_LENGTH);
      const longUrl = `https://example.com/${longPath}`;
      expect(longUrl.length).toBeGreaterThan(MAX_URL_LENGTH);
      expect(isValidUrl(longUrl)).toBe(false);
    });

    it("accepts URL exactly at MAX_URL_LENGTH", () => {
      const base = "https://example.com/";
      const padding = "a".repeat(MAX_URL_LENGTH - base.length);
      const url = base + padding;
      expect(url.length).toBe(MAX_URL_LENGTH);
      expect(isValidUrl(url)).toBe(true);
    });

    it("rejects URL one character over MAX_URL_LENGTH", () => {
      const base = "https://example.com/";
      const padding = "a".repeat(
        MAX_URL_LENGTH - base.length + 1
      );
      const url = base + padding;
      expect(url.length).toBe(MAX_URL_LENGTH + 1);
      expect(isValidUrl(url)).toBe(false);
    });
  });
});

describe("normalizeUrl", () => {
  it("prepends https:// when no protocol is present", () => {
    expect(normalizeUrl("example.com")).toBe(
      "https://example.com"
    );
  });

  it("preserves existing https:// protocol", () => {
    expect(normalizeUrl("https://example.com")).toBe(
      "https://example.com"
    );
  });

  it("preserves existing http:// protocol", () => {
    expect(normalizeUrl("http://example.com")).toBe(
      "http://example.com"
    );
  });

  it("preserves HTTP:// with uppercase letters", () => {
    expect(normalizeUrl("HTTP://example.com")).toBe(
      "HTTP://example.com"
    );
  });

  it("trims leading and trailing whitespace", () => {
    expect(normalizeUrl("  example.com  ")).toBe(
      "https://example.com"
    );
  });

  it("trims whitespace around a full URL", () => {
    expect(normalizeUrl("  https://example.com  ")).toBe(
      "https://example.com"
    );
  });

  it("prepends https:// to domain with path", () => {
    expect(normalizeUrl("example.com/path")).toBe(
      "https://example.com/path"
    );
  });

  it("does not double-prefix a URL with protocol", () => {
    const result = normalizeUrl("https://example.com");
    expect(result).not.toContain("https://https://");
  });

  it.each([
    "ftp://example.com",
    "file:///etc/passwd",
    "gopher://example.com",
    "FTP://example.com",
    "view-source+x://example.com",
  ])("leaves a URL with a non-http scheme unchanged: %s", (input) => {
    expect(normalizeUrl(input)).toBe(input);
    expect(isValidUrl(normalizeUrl(input))).toBe(false);
  });

  it("prefixes a host with a port", () => {
    expect(normalizeUrl("example.com:8080/path")).toBe(
      "https://example.com:8080/path"
    );
  });

  it("turns a scheme without slashes into an invalid URL", () => {
    expect(isValidUrl(normalizeUrl("javascript:alert(1)"))).toBe(false);
    expect(isValidUrl(normalizeUrl("data:text/html,hi"))).toBe(false);
  });
});

describe("isRedirected", () => {
  it("is false when the URLs are identical", () => {
    expect(
      isRedirected("https://example.com/page", "https://example.com/page")
    ).toBe(false);
  });

  it("is false when only a trailing slash after the origin differs", () => {
    expect(
      isRedirected("https://example.com", "https://example.com/")
    ).toBe(false);
  });

  it("is false when the host differs only by letter case", () => {
    expect(
      isRedirected("https://Example.com/", "https://example.com/")
    ).toBe(false);
  });

  it("is true when the path differs", () => {
    expect(
      isRedirected("https://example.com/a", "https://example.com/b")
    ).toBe(true);
  });

  it("is true when the host differs", () => {
    expect(
      isRedirected("https://example.com", "https://www.example.com/")
    ).toBe(true);
  });

  it("is true when the scheme differs", () => {
    expect(
      isRedirected("http://example.com/", "https://example.com/")
    ).toBe(true);
  });

  it("falls back to string comparison for unparseable input", () => {
    expect(isRedirected("not a url", "not a url")).toBe(false);
    expect(isRedirected("not a url", "another one")).toBe(true);
  });
});

describe("extractDomain", () => {
  it("extracts hostname from a full URL", () => {
    expect(extractDomain("https://www.example.com/path")).toBe(
      "example.com"
    );
  });

  it("strips www. prefix", () => {
    expect(extractDomain("https://www.google.com")).toBe(
      "google.com"
    );
  });

  it("preserves subdomain that is not www", () => {
    expect(extractDomain("https://blog.example.com")).toBe(
      "blog.example.com"
    );
  });

  it("handles URL with port", () => {
    expect(extractDomain("https://example.com:3000")).toBe(
      "example.com"
    );
  });

  it("returns the input string for an invalid URL", () => {
    expect(extractDomain("not-a-url")).toBe("not-a-url");
  });

  it("handles URL with authentication info", () => {
    expect(
      extractDomain("https://user:pass@example.com")
    ).toBe("example.com");
  });

  it("handles IP address URL", () => {
    expect(extractDomain("http://192.168.1.1")).toBe(
      "192.168.1.1"
    );
  });
});

describe("isSafeUrl", () => {
  describe("allows safe public URLs", () => {
    it("allows standard public domain", () => {
      expect(isSafeUrl("https://example.com")).toBe(true);
    });

    it("allows public IP address", () => {
      expect(isSafeUrl("http://93.184.216.34")).toBe(true);
    });

    it("allows URL with path and query", () => {
      expect(
        isSafeUrl("https://api.example.com/v1?key=abc")
      ).toBe(true);
    });
  });

  describe("blocks loopback addresses", () => {
    it("blocks localhost", () => {
      expect(isSafeUrl("http://localhost")).toBe(false);
    });

    it("blocks 127.0.0.1", () => {
      expect(isSafeUrl("http://127.0.0.1")).toBe(false);
    });

    it("blocks IPv6 loopback [::1]", () => {
      expect(isSafeUrl("http://[::1]")).toBe(false);
    });

    it("blocks 0.0.0.0", () => {
      expect(isSafeUrl("http://0.0.0.0")).toBe(false);
    });

    it("blocks 127.x.x.x range", () => {
      expect(isSafeUrl("http://127.0.0.2")).toBe(false);
    });
  });

  describe("blocks private IPv4 ranges", () => {
    it("blocks 10.0.0.0/8 range", () => {
      expect(isSafeUrl("http://10.0.0.1")).toBe(false);
    });

    it("blocks 10.255.255.255", () => {
      expect(isSafeUrl("http://10.255.255.255")).toBe(false);
    });

    it("blocks 172.16.0.0/12 range lower bound", () => {
      expect(isSafeUrl("http://172.16.0.1")).toBe(false);
    });

    it("blocks 172.31.255.255 upper bound", () => {
      expect(isSafeUrl("http://172.31.255.255")).toBe(false);
    });

    it("allows 172.15.0.1 just below private range", () => {
      expect(isSafeUrl("http://172.15.0.1")).toBe(true);
    });

    it("allows 172.32.0.1 just above private range", () => {
      expect(isSafeUrl("http://172.32.0.1")).toBe(true);
    });

    it("blocks 192.168.0.0/16 range", () => {
      expect(isSafeUrl("http://192.168.1.1")).toBe(false);
    });

    it("blocks 192.168.255.255", () => {
      expect(isSafeUrl("http://192.168.255.255")).toBe(false);
    });
  });

  describe("blocks cloud metadata endpoints", () => {
    it("blocks AWS metadata endpoint 169.254.169.254", () => {
      expect(isSafeUrl("http://169.254.169.254")).toBe(false);
    });

    it("blocks GCP metadata endpoint", () => {
      expect(
        isSafeUrl("http://metadata.google.internal")
      ).toBe(false);
    });
  });

  describe("blocks link-local addresses", () => {
    it("blocks 169.254.x.x link-local", () => {
      expect(isSafeUrl("http://169.254.1.1")).toBe(false);
    });
  });

  describe("blocks private and mapped IPv6 ranges", () => {
    it("blocks IPv4-mapped loopback", () => {
      expect(isSafeUrl("http://[::ffff:127.0.0.1]")).toBe(false);
    });

    it("blocks IPv4-mapped private address", () => {
      expect(isSafeUrl("http://[::ffff:192.168.1.1]")).toBe(
        false
      );
    });

    it("blocks IPv4-mapped link-local metadata endpoint", () => {
      expect(
        isSafeUrl("http://[::ffff:169.254.169.254]")
      ).toBe(false);
    });

    it("blocks IPv4-compatible loopback", () => {
      expect(isSafeUrl("http://[::127.0.0.1]")).toBe(false);
    });

    it("blocks IPv6 link-local address", () => {
      expect(isSafeUrl("http://[fe80::1]")).toBe(false);
    });

    it("blocks IPv6 unique local address", () => {
      expect(isSafeUrl("http://[fd00::1]")).toBe(false);
    });

    it("blocks IPv6 unspecified address", () => {
      expect(isSafeUrl("http://[::]")).toBe(false);
    });

    it("blocks NAT64-mapped loopback", () => {
      expect(isSafeUrl("http://[64:ff9b::7f00:1]")).toBe(false);
    });

    it("allows IPv4-mapped public address", () => {
      expect(isSafeUrl("http://[::ffff:8.8.8.8]")).toBe(true);
    });

    it("allows public IPv6 documentation address", () => {
      expect(isSafeUrl("http://[2001:db8::1]")).toBe(true);
    });
  });

  describe("blocks reserved TLDs", () => {
    it("blocks .local TLD", () => {
      expect(isSafeUrl("http://myhost.local")).toBe(false);
    });

    it("blocks .internal TLD", () => {
      expect(isSafeUrl("http://service.internal")).toBe(false);
    });

    it("blocks .localhost TLD", () => {
      expect(isSafeUrl("http://app.localhost")).toBe(false);
    });
  });

  describe("blocks 0.0.0.0/8 range", () => {
    it("blocks 0.1.2.3", () => {
      expect(isSafeUrl("http://0.1.2.3")).toBe(false);
    });
  });

  describe("blocks other reserved IPv4 ranges", () => {
    it.each([
      ["100.64.0.1", "shared address space lower bound"],
      ["100.100.100.200", "shared address space metadata address"],
      ["100.127.255.255", "shared address space upper bound"],
      ["192.0.0.1", "192.0.0.0/24 protocol assignments"],
      ["198.18.0.1", "198.18.0.0/15 lower half"],
      ["198.19.255.255", "198.18.0.0/15 upper half"],
      ["224.0.0.1", "multicast"],
      ["240.0.0.1", "reserved"],
      ["255.255.255.255", "broadcast"],
    ])("blocks %s (%s)", (address) => {
      expect(isSafeUrl(`http://${address}`)).toBe(false);
    });

    it.each([
      ["100.63.255.255", "just below shared address space"],
      ["100.128.0.1", "just above shared address space"],
      ["192.0.1.1", "outside 192.0.0.0/24"],
      ["198.17.255.255", "just below benchmarking range"],
      ["198.20.0.1", "just above benchmarking range"],
      ["223.255.255.255", "just below multicast"],
    ])("allows %s (%s)", (address) => {
      expect(isSafeUrl(`http://${address}`)).toBe(true);
    });

    it("blocks an IPv4-mapped address in a reserved range", () => {
      expect(isSafeUrl("http://[::ffff:100.100.100.200]")).toBe(false);
    });

    it("blocks non-canonical IPv4 notation that normalizes to loopback", () => {
      expect(isSafeUrl("http://2130706433")).toBe(false);
      expect(isSafeUrl("http://0x7f.1")).toBe(false);
    });
  });

  describe("handles invalid input", () => {
    it("returns false for invalid URL string", () => {
      expect(isSafeUrl("not-a-url")).toBe(false);
    });

    it("returns false for empty string", () => {
      expect(isSafeUrl("")).toBe(false);
    });
  });
});

describe("isSafeAddress", () => {
  it.each(["93.184.216.34", "8.8.8.8", "2606:2800:220:1::1"])(
    "allows public address %s",
    (address) => {
      expect(isSafeAddress(address)).toBe(true);
    }
  );

  it.each([
    "127.0.0.1",
    "10.0.0.1",
    "169.254.169.254",
    "100.100.100.200",
    "::1",
    "::",
    "fe80::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "fe80::1%eth0",
    "FE80::1",
  ])("blocks private or reserved address %s", (address) => {
    expect(isSafeAddress(address)).toBe(false);
  });

  it("allows an IPv4-mapped public address in dotted form", () => {
    expect(isSafeAddress("::ffff:8.8.8.8")).toBe(true);
  });

  it("returns false for an unparseable address", () => {
    expect(isSafeAddress("")).toBe(false);
    expect(isSafeAddress("not an address")).toBe(false);
  });
});

describe("sanitizeHexColor", () => {
  const FALLBACK = "#000000";

  describe("accepts valid hex colors", () => {
    it("accepts 3-digit hex color", () => {
      expect(sanitizeHexColor("#abc", FALLBACK)).toBe("#abc");
    });

    it("accepts 6-digit hex color", () => {
      expect(sanitizeHexColor("#aabbcc", FALLBACK)).toBe(
        "#aabbcc"
      );
    });

    it("accepts 8-digit hex color with alpha", () => {
      expect(sanitizeHexColor("#aabbccdd", FALLBACK)).toBe(
        "#aabbccdd"
      );
    });

    it("accepts uppercase hex color", () => {
      expect(sanitizeHexColor("#AABBCC", FALLBACK)).toBe(
        "#AABBCC"
      );
    });

    it("accepts mixed case hex color", () => {
      expect(sanitizeHexColor("#AaBbCc", FALLBACK)).toBe(
        "#AaBbCc"
      );
    });

    it("accepts 4-digit hex with alpha shorthand", () => {
      expect(sanitizeHexColor("#abcd", FALLBACK)).toBe(
        "#abcd"
      );
    });
  });

  describe("rejects invalid values and returns fallback", () => {
    it("rejects hex without # prefix", () => {
      expect(sanitizeHexColor("aabbcc", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects rgb() notation", () => {
      expect(
        sanitizeHexColor("rgb(255,0,0)", FALLBACK)
      ).toBe(FALLBACK);
    });

    it("rejects named color", () => {
      expect(sanitizeHexColor("red", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects empty string", () => {
      expect(sanitizeHexColor("", FALLBACK)).toBe(FALLBACK);
    });

    it("rejects hex with invalid characters", () => {
      expect(sanitizeHexColor("#gghhii", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects 1-digit hex", () => {
      expect(sanitizeHexColor("#a", FALLBACK)).toBe(FALLBACK);
    });

    it("rejects 2-digit hex", () => {
      expect(sanitizeHexColor("#ab", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects 5-digit hex", () => {
      expect(sanitizeHexColor("#abcde", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects 7-digit hex", () => {
      expect(sanitizeHexColor("#abcdef1", FALLBACK)).toBe(
        FALLBACK
      );
    });

    it("rejects 9+ digit hex", () => {
      expect(
        sanitizeHexColor("#aabbccdde", FALLBACK)
      ).toBe(FALLBACK);
    });

    it("rejects XSS payload in color value", () => {
      expect(
        sanitizeHexColor(
          '#"><script>alert(1)</script>',
          FALLBACK
        )
      ).toBe(FALLBACK);
    });
  });

  it("returns custom fallback when provided", () => {
    expect(sanitizeHexColor("invalid", "#ffffff")).toBe(
      "#ffffff"
    );
  });
});
