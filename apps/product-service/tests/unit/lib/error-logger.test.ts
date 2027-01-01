
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { logApiError } from "../../../src/lib/error-logger";

const baseEntry = {
  requestId: "test-request-001",
  method: "GET",
  route: "/api/products",
  statusCode: 400,
  code: "VALIDATION_ERROR" as const,
};

describe("logApiError", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("Log severity", () => {
    it.each([
      400,
      401,
      403,
      404,
      409,
      422,
      429,
      499,
    ])("logs HTTP %s as a warning", (statusCode) => {
      logApiError({
        ...baseEntry,
        statusCode,
      });

      expect(console.warn).toHaveBeenCalledTimes(1);
      expect(console.error).not.toHaveBeenCalled();

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.level).toBe("warn");
      expect(log.statusCode).toBe(statusCode);
    });

    it.each([
      500,
      501,
      502,
      503,
      504,
      599,
    ])("logs HTTP %s as an error", (statusCode) => {
      logApiError({
        ...baseEntry,
        statusCode,
        code: "INTERNAL_SERVER_ERROR",
      });

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.warn).not.toHaveBeenCalled();

      const calls = vi.mocked(console.error).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.level).toBe("error");
      expect(log.statusCode).toBe(statusCode);
    });
  });

  describe("Structured log format", () => {
    it("produces a valid JSON string", () => {
      logApiError(baseEntry);

      const calls = vi.mocked(console.warn).mock.calls;
      const message = calls[0][0];

      expect(typeof message).toBe("string");

      expect(() => JSON.parse(String(message)))
        .not.toThrow();
    });

    it("includes all required log properties", () => {
      logApiError(baseEntry);

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log).toEqual({
        timestamp: expect.any(String),
        level: "warn",
        service: "product-service",
        event: "api_request_failed",
        requestId: "test-request-001",
        method: "GET",
        route: "/api/products",
        statusCode: 400,
        code: "VALIDATION_ERROR",
      });
    });

    it("generates a valid ISO timestamp", () => {
      logApiError(baseEntry);

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      const timestamp = new Date(log.timestamp);

      expect(Number.isNaN(timestamp.getTime()))
        .toBe(false);

      expect(timestamp.toISOString())
        .toBe(log.timestamp);
    });

    it("preserves the request ID", () => {
      logApiError({
        ...baseEntry,
        requestId: "unique-request-123",
      });

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.requestId).toBe("unique-request-123");
    });

    it.each([
      "GET",
      "POST",
      "PUT",
      "DELETE",
    ])("preserves the %s request method", (method) => {
      logApiError({
        ...baseEntry,
        method,
      });

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.method).toBe(method);
    });

    it("preserves the request route", () => {
      logApiError({
        ...baseEntry,
        route: "/api/products/PRD-001",
      });

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.route).toBe("/api/products/PRD-001");
    });

    it("preserves database unavailable error codes", () => {
      logApiError({
        ...baseEntry,
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });

      const calls = vi.mocked(console.error).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.code).toBe("DATABASE_UNAVAILABLE");
      expect(log.statusCode).toBe(503);
    });

    it("does not mutate the supplied log entry", () => {
      const entry = { ...baseEntry };
      const original = { ...entry };

      logApiError(entry);

      expect(entry).toEqual(original);
    });

    it("does not serialize unexpected internal fields", () => {
      const entry = {
        ...baseEntry,
        password: "dummy-secret",
        stack: "Internal stack trace",
      };

      logApiError(entry);

      const calls = vi.mocked(console.warn).mock.calls;
      const message = String(calls[0][0]);
      const log = JSON.parse(message);

      expect(log).not.toHaveProperty("password");
      expect(log).not.toHaveProperty("stack");
      expect(message).not.toContain("dummy-secret");
      expect(message).not.toContain("Internal stack trace");
    });
  });
});
