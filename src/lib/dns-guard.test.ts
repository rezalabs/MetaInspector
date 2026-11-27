import { assertPublicHost } from "./dns-guard";

const mockLookup = jest.fn();
jest.mock("node:dns/promises", () => ({
  lookup: (...args: unknown[]) => mockLookup(...args),
}));

function resolvesTo(...addresses: string[]): void {
  mockLookup.mockResolvedValue(
    addresses.map((address) => ({
      address,
      family: address.includes(":") ? 6 : 4,
    }))
  );
}

describe("assertPublicHost", () => {
  it("accepts a name that resolves only to public addresses", async () => {
    resolvesTo("93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946");

    await expect(
      assertPublicHost("example.com")
    ).resolves.toBeUndefined();
    expect(mockLookup).toHaveBeenCalledWith("example.com", {
      all: true,
      verbatim: true,
    });
  });

  it.each([
    ["loopback", "127.0.0.1"],
    ["private 10/8", "10.1.2.3"],
    ["private 192.168/16", "192.168.0.10"],
    ["cloud metadata", "169.254.169.254"],
    ["shared address space", "100.100.100.200"],
    ["IPv6 loopback", "::1"],
    ["IPv6 unique local", "fd12:3456::1"],
    ["IPv4-mapped loopback in dotted form", "::ffff:127.0.0.1"],
    ["IPv6 link-local with zone", "fe80::1%eth0"],
  ])("rejects a name that resolves to %s", async (_label, address) => {
    resolvesTo(address);

    await expect(assertPublicHost("attacker.example")).rejects.toThrow(
      "URL resolves to a private or internal address"
    );
  });

  it("rejects when any one answer is private among public answers", async () => {
    resolvesTo("93.184.216.34", "127.0.0.1");

    await expect(assertPublicHost("mixed.example")).rejects.toThrow(
      "URL resolves to a private or internal address"
    );
  });

  it("rejects an answer that is not an IP address", async () => {
    resolvesTo("not-an-ip");

    await expect(assertPublicHost("odd.example")).rejects.toThrow(
      "URL resolves to a private or internal address"
    );
  });

  it("reports a lookup failure as an unresolvable host", async () => {
    mockLookup.mockRejectedValue(new Error("getaddrinfo ENOTFOUND"));

    await expect(assertPublicHost("missing.example")).rejects.toThrow(
      "Could not resolve host: missing.example"
    );
  });

  it("reports an empty answer as an unresolvable host", async () => {
    mockLookup.mockResolvedValue([]);

    await expect(assertPublicHost("empty.example")).rejects.toThrow(
      "Could not resolve host: empty.example"
    );
  });

  it("skips the lookup for IPv4 and bracketed IPv6 literals", async () => {
    await assertPublicHost("93.184.216.34");
    await assertPublicHost("[2606:2800:220:1::1]");

    expect(mockLookup).not.toHaveBeenCalled();
  });
});
