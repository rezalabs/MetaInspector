import { NextRequest } from "next/server";
import { POST } from "./route";

/**
 * Each request uses a distinct synthetic client IP so the module-level
 * in-memory rate limiter cannot couple independent test cases.
 */
let ipCounter = 0;

function makeRequest(body: string): NextRequest {
  ipCounter += 1;
  return new NextRequest("http://localhost/api/scrape", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": `10.11.12.${ipCounter}`,
    },
    body,
  });
}

describe("POST /api/scrape body validation", () => {
  it("rejects a JSON null body with 400 instead of throwing", async () => {
    const response = await POST(makeRequest("null"));
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.success).toBe(false);
    expect(json.data).toBeNull();
  });

  it("rejects a numeric url field with 400", async () => {
    const response = await POST(
      makeRequest(JSON.stringify({ url: 123 }))
    );
    expect(response.status).toBe(400);
  });

  it("rejects an object url field with 400", async () => {
    const response = await POST(
      makeRequest(
        JSON.stringify({ url: { href: "https://example.com" } })
      )
    );
    expect(response.status).toBe(400);
  });

  it("rejects an array body with 400", async () => {
    const response = await POST(makeRequest("[]"));
    expect(response.status).toBe(400);
  });

  it.each([
    "ftp://example.com/file",
    "file:///etc/passwd",
    "gopher://example.com",
  ])("rejects a non-http scheme with 400: %s", async (url) => {
    const response = await POST(makeRequest(JSON.stringify({ url })));
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error).toBe(
      "Invalid URL. Provide a valid http or https URL."
    );
  });

  it("rejects a bare string body with 400", async () => {
    const response = await POST(
      makeRequest(JSON.stringify("https://example.com"))
    );
    expect(response.status).toBe(400);
  });
});
