
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { handleApiError } from "../../../src/lib/error-handler";

import { AppError } from "../../../src/errors/app-error";
import { ValidationError } from "../../../src/errors/validation-error";
import { NotFoundError } from "../../../src/errors/not-found-error";
import { ConflictError } from "../../../src/errors/conflict-error";

import {
  DatabaseError,
  DatabaseUnavailableError,
} from "../../../src/errors/database-error";

import { Prisma } from "../../../src/generated/prisma/client";

const context = {
  method: "GET",
  route: "/api/products",
};

describe("handleApiError", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  describe("Operational application errors", () => {
    it("returns HTTP 400 for validation errors", async () => {
      const response = handleApiError(
        new ValidationError("Invalid product"),
        context
      );

      expect(response.status).toBe(400);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid product",
        },
      });
    });

    it("includes validation field details", async () => {
      const details = [
        {
          field: "price",
          message: "Price must be non-negative",
        },
        {
          field: "name",
          message: "Name is required",
        },
      ];

      const response = handleApiError(
        new ValidationError("Validation failed", details),
        context
      );

      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.details).toEqual(details);
    });

    it("omits empty validation details", async () => {
      const response = handleApiError(
        new ValidationError("Validation failed", []),
        context
      );

      const body = await response.json();

      expect(body.error).not.toHaveProperty("details");
    });

    it("preserves invalid JSON error codes", async () => {
      const response = handleApiError(
        new ValidationError(
          "Invalid JSON",
          undefined,
          "INVALID_JSON"
        ),
        context
      );

      expect(response.status).toBe(400);
      expect((await response.json()).error.code)
        .toBe("INVALID_JSON");
    });

    it("preserves invalid query parameter error codes", async () => {
      const response = handleApiError(
        new ValidationError(
          "Invalid page",
          undefined,
          "INVALID_QUERY_PARAMETERS"
        ),
        context
      );

      expect(response.status).toBe(400);
      expect((await response.json()).error.code)
        .toBe("INVALID_QUERY_PARAMETERS");
    });

    it("returns HTTP 404 for missing products", async () => {
      const response = handleApiError(
        new NotFoundError(
          "Product not found",
          "PRODUCT_NOT_FOUND"
        ),
        context
      );

      expect(response.status).toBe(404);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "PRODUCT_NOT_FOUND",
          message: "Product not found",
        },
      });
    });

    it("returns HTTP 404 for missing resources", async () => {
      const response = handleApiError(
        new NotFoundError(),
        context
      );

      expect(response.status).toBe(404);
      expect((await response.json()).error.code)
        .toBe("NOT_FOUND");
    });

    it("returns HTTP 409 for resource conflicts", async () => {
      const response = handleApiError(
        new ConflictError("Duplicate product"),
        context
      );

      expect(response.status).toBe(409);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Duplicate product",
        },
      });
    });
  });

  describe("Database errors and sanitization", () => {
    it("returns sanitized HTTP 500 database errors", async () => {
      const response = handleApiError(
        new DatabaseError("Sensitive database information"),
        context
      );

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Database operation failed",
        },
      });
    });

    it("returns sanitized HTTP 503 database errors", async () => {
      const response = handleApiError(
        new DatabaseUnavailableError(
          "Internal database connection information"
        ),
        context
      );

      expect(response.status).toBe(503);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "Database is temporarily unavailable",
        },
      });
    });

    it.each([
      "P1001",
      "P1002",
      "P1017",
      "P2024",
    ])("maps Prisma %s to HTTP 503", async (code) => {
      const error =
        new Prisma.PrismaClientKnownRequestError(
          "Internal Prisma error",
          {
            code,
            clientVersion: "7.10.1",
          }
        );

      const response = handleApiError(error, context);

      expect(response.status).toBe(503);
      expect((await response.json()).error.code)
        .toBe("DATABASE_UNAVAILABLE");
    });

    it("maps Prisma P2002 to HTTP 409", async () => {
      const error =
        new Prisma.PrismaClientKnownRequestError(
          "Unique constraint failed",
          {
            code: "P2002",
            clientVersion: "7.10.1",
          }
        );

      const response = handleApiError(error, context);

      expect(response.status).toBe(409);
      expect((await response.json()).error.code)
        .toBe("CONFLICT");
    });

    it("maps Prisma P2025 to HTTP 404", async () => {
      const error =
        new Prisma.PrismaClientKnownRequestError(
          "Record not found",
          {
            code: "P2025",
            clientVersion: "7.10.1",
          }
        );

      const response = handleApiError(error, context);

      expect(response.status).toBe(404);
      expect((await response.json()).error.code)
        .toBe("NOT_FOUND");
    });
  });

  describe("Unexpected and non-operational errors", () => {
    it.each([
      new Error("Internal system information"),
      new TypeError("Unexpected type"),
      new SyntaxError("Unexpected syntax"),
      "Unexpected string",
      123,
      null,
      undefined,
      {},
    ])("returns HTTP 500 for unexpected error %#", async (error) => {
      const response = handleApiError(error, context);

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
        },
      });
    });

    it("sanitizes non-operational application errors", async () => {
      const error = new AppError(
        "Sensitive internal information",
        400,
        "BAD_REQUEST",
        undefined,
        false
      );

      const response = handleApiError(error, context);

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
        },
      });
    });

    it.each([
      200,
      301,
      399,
      400.5,
      500,
      502,
      600,
      NaN,
      Infinity,
    ])("rejects unsupported application status %s", async (status) => {
      const error = new AppError(
        "Unsupported application status",
        status,
        "BAD_REQUEST"
      );

      const response = handleApiError(error, context);

      expect(response.status).toBe(500);
      expect((await response.json()).error.code)
        .toBe("INTERNAL_SERVER_ERROR");
    });
  });

  describe("Response headers and request IDs", () => {
    it("returns a valid UUID request ID", () => {
      const response = handleApiError(
        new ValidationError(),
        context
      );

      expect(response.headers.get("X-Request-ID"))
        .toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
    });

    it("generates unique request IDs", () => {
      const first = handleApiError(
        new ValidationError(),
        context
      );

      const second = handleApiError(
        new ValidationError(),
        context
      );

      expect(first.headers.get("X-Request-ID"))
        .not.toBe(second.headers.get("X-Request-ID"));
    });

    it("prevents caching of error responses", () => {
      const response = handleApiError(
        new ValidationError(),
        context
      );

      expect(response.headers.get("Cache-Control"))
        .toBe("no-store");
    });

    it("returns JSON content type", () => {
      const response = handleApiError(
        new ValidationError(),
        context
      );

      expect(response.headers.get("Content-Type"))
        .toContain("application/json");
    });
  });

  describe("Structured logging integration", () => {
    it("logs HTTP 400 errors as warnings", () => {
      handleApiError(new ValidationError(), context);

      expect(console.warn).toHaveBeenCalledTimes(1);
      expect(console.error).not.toHaveBeenCalled();
    });

    it("logs HTTP 500 errors as errors", () => {
      handleApiError(new Error("Internal error"), context);

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.warn).not.toHaveBeenCalled();
    });

    it("logs HTTP 503 errors as errors", () => {
      handleApiError(
        new DatabaseUnavailableError(),
        context
      );

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.warn).not.toHaveBeenCalled();
    });

    it("uses the same request ID in logs and response", () => {
      const response = handleApiError(
        new ValidationError(),
        context
      );

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log.requestId).toBe(
        response.headers.get("X-Request-ID")
      );
    });

    it("includes request metadata in structured logs", () => {
      handleApiError(
        new ConflictError(),
        {
          method: "POST",
          route: "/api/products",
        }
      );

      const calls = vi.mocked(console.warn).mock.calls;
      const log = JSON.parse(String(calls[0][0]));

      expect(log).toMatchObject({
        level: "warn",
        service: "product-service",
        event: "api_request_failed",
        method: "POST",
        route: "/api/products",
        statusCode: 409,
        code: "CONFLICT",
      });
    });

    it("does not expose internal error messages in logs", () => {
      const sensitiveMessage =
        "Sensitive internal database information";

      handleApiError(
        new Error(sensitiveMessage),
        context
      );

      const calls = vi.mocked(console.error).mock.calls;

      expect(String(calls[0][0]))
        .not.toContain(sensitiveMessage);
    });
  });
});
