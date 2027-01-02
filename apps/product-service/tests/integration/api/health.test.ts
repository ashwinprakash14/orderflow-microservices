import { describe, expect, it } from "vitest";

import { GET } from "../../../src/app/api/health/route";

describe("GET /api/health", () => {
  it("returns HTTP 200", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
  });

  it("returns the correct service name", async () => {
    const response = await GET();
    const body = await response.json();

    expect(body.service).toBe("product-service");
  });

  it("returns UP status", async () => {
    const response = await GET();
    const body = await response.json();

    expect(body.status).toBe("UP");
  });

  it("returns a valid ISO timestamp", async () => {
    const response = await GET();
    const body = await response.json();

    expect(typeof body.timestamp).toBe("string");

    expect(
      new Date(body.timestamp).toISOString()
    ).toBe(body.timestamp);
  });

  it("returns a current timestamp", async () => {
    const before = Date.now();

    const response = await GET();
    const body = await response.json();

    const after = Date.now();
    const timestamp = Date.parse(body.timestamp);

    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });

  it("returns JSON content", async () => {
    const response = await GET();

    expect(response.headers.get("content-type"))
      .toContain("application/json");
  });
});
