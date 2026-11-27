import { MAX_URL_LENGTH } from "./constants";

export function isValidUrl(input: string): boolean {
  if (!input || input.length > MAX_URL_LENGTH) {
    return false;
  }

  try {
    const url = new URL(input);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const URL_SCHEME_PREFIX = /^[a-z][a-z0-9+.-]*:\/\//i;

/**
 * Trims the input and prepends https:// when it carries no scheme. Input
 * that already has a scheme is returned unchanged, so isValidUrl rejects
 * schemes other than http and https instead of mangling them into a host.
 */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (URL_SCHEME_PREFIX.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * True when the fetched URL differs from the submitted one. Both are
 * compared in WHATWG-normalized form, so a bare origin and the same origin
 * with a trailing slash count as the same URL.
 */
export function isRedirected(
  submittedUrl: string,
  finalUrl: string
): boolean {
  try {
    return new URL(submittedUrl).href !== new URL(finalUrl).href;
  } catch {
    return submittedUrl !== finalUrl;
  }
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** True when the first three octets address a reserved or private IPv4 range. */
function isUnsafeIpv4(a: number, b: number, c: number): boolean {
  return (
    a === 0 ||                           // 0.0.0.0/8
    a === 10 ||                          // 10.0.0.0/8
    (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 shared address space
    a === 127 ||                         // 127.0.0.0/8
    (a === 169 && b === 254) ||          // 169.254.0.0/16 link-local
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12
    (a === 192 && b === 0 && c === 0) || // 192.0.0.0/24 protocol assignments
    (a === 192 && b === 168) ||          // 192.168.0.0/16
    (a === 198 && (b === 18 || b === 19)) || // 198.18.0.0/15 benchmarking
    a >= 224                             // 224.0.0.0/4 multicast, 240.0.0.0/4 reserved
  );
}

/**
 * Expands a compressed IPv6 host (without brackets) into its eight 16-bit
 * groups. Returns null when the input is not a plain hexadecimal IPv6
 * address. WHATWG URL parsing has already compressed valid addresses and
 * converted dotted-quad tails to hexadecimal.
 */
function expandIpv6(host: string): number[] | null {
  if (!host.includes(":")) return null;

  const halves = host.split("::");
  if (halves.length > 2) return null;

  const parseGroups = (segment: string): number[] | null => {
    if (segment === "") return [];
    const groups: number[] = [];
    for (const group of segment.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      groups.push(parseInt(group, 16));
    }
    return groups;
  };

  const left = parseGroups(halves[0]);
  if (left === null) return null;

  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }

  const right = parseGroups(halves[1]);
  if (right === null) return null;

  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;

  return [
    ...left,
    ...new Array<number>(missing).fill(0),
    ...right,
  ];
}

/**
 * True when an IPv6 host addresses loopback, unspecified, link-local,
 * unique-local, or embeds an unsafe IPv4 address (IPv4-mapped,
 * IPv4-compatible, or the NAT64 well-known prefix).
 */
function isUnsafeIpv6(host: string): boolean {
  const groups = expandIpv6(host);
  if (!groups) return false;

  if (groups.every((value) => value === 0)) return true; // ::
  if (
    groups.slice(0, 7).every((value) => value === 0) &&
    groups[7] === 1
  ) {
    return true; // ::1
  }

  const g5 = groups[5];
  const g6 = groups[6];

  const isIpv4Compatible = groups
    .slice(0, 6)
    .every((value) => value === 0);
  const isIpv4Mapped =
    groups.slice(0, 5).every((value) => value === 0) &&
    g5 === 0xffff;
  const isNat64 =
    groups[0] === 0x64 &&
    groups[1] === 0xff9b &&
    groups.slice(2, 6).every((value) => value === 0);

  if (isIpv4Compatible || isIpv4Mapped || isNat64) {
    const a = (g6 >> 8) & 0xff;
    const b = g6 & 0xff;
    const c = (groups[7] >> 8) & 0xff;
    if (isUnsafeIpv4(a, b, c)) return true;
  }

  if ((groups[0] & 0xffc0) === 0xfe80) return true; // fe80::/10
  if ((groups[0] & 0xfe00) === 0xfc00) return true; // fc00::/7

  return false;
}

/**
 * True when a WHATWG-normalized hostname is not a loopback, private,
 * reserved, link-local, unique-local, or cloud metadata name or address.
 */
function isSafeHostname(hostname: string): boolean {
  // Block loopback
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname === "::1" ||
    hostname === "0.0.0.0"
  ) {
    return false;
  }

  // Block cloud metadata endpoints
  if (
    hostname === "169.254.169.254" ||
    hostname === "metadata.google.internal"
  ) {
    return false;
  }

  // Block private/reserved IPv4 ranges
  const ipv4Match = hostname.match(
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
  );
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    const c = Number(ipv4Match[3]);
    if (isUnsafeIpv4(a, b, c)) {
      return false;
    }
  }

  // Block private/reserved IPv6 ranges, including IPv4-mapped addresses
  const ipv6Host =
    hostname.startsWith("[") && hostname.endsWith("]")
      ? hostname.slice(1, -1)
      : hostname;
  if (ipv6Host.includes(":") && isUnsafeIpv6(ipv6Host)) {
    return false;
  }

  // Block .local, .internal, and .localhost TLDs
  if (
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    return false;
  }

  return true;
}

/**
 * Blocks SSRF by rejecting URLs whose host names a private or internal
 * target: loopback, private and reserved IPv4 ranges, link-local, unique
 * local, IPv4-mapped IPv6, cloud metadata endpoints, and internal TLDs.
 * Inspects the URL text only; use assertPublicHost to check what a domain
 * name resolves to.
 */
export function isSafeUrl(input: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return false;
  }

  return isSafeHostname(parsed.hostname.toLowerCase());
}

/**
 * True when an IP address string, as returned by a DNS lookup, is not a
 * private or reserved address. Accepts IPv4, IPv6, and IPv6 with a zone
 * identifier or a dotted-quad tail.
 */
export function isSafeAddress(address: string): boolean {
  const unzoned = address.split("%")[0].toLowerCase();
  const host = unzoned.includes(":") ? `[${unzoned}]` : unzoned;

  let parsed: URL;
  try {
    parsed = new URL(`http://${host}`);
  } catch {
    return false;
  }

  return isSafeHostname(parsed.hostname);
}

/** Validates that a value looks like a CSS hex color. */
export function sanitizeHexColor(
  value: string,
  fallback: string
): string {
  return /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
    value
  )
    ? value
    : fallback;
}
