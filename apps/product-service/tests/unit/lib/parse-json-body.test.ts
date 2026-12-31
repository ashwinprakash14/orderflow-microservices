
import { describe, it, expect, vi } from "vitest";

import { parseJsonBody } from "../../../src/lib/parse-json-body";

import { ValidationError } from "../../../src/errors/validation-error";

import { AppError } from "../../../src/errors/app-error";

function createRequest(body?: string): Request {
  return new Request("http://localhost:4001/api/products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
  });
}

describe("parseJsonBody", () => {
  describe("Valid JSON request bodies", () => {
    it("should parse a valid product object", async () => {
      const product = {
        name: "Gaming Monitor",
        description: "27-inch gaming monitor",
        category: "Electronics",
        price: 14999.99,
        currency: "INR",
        stock: 10,
      };

      const request = createRequest(
        JSON.stringify(product)
      );

      const result = await parseJsonBody(request);

      expect(result).toEqual(product);
    });

    it("should parse nested JSON objects", async () => {
      const input = {
        product: {
          name: "Monitor",
          specifications: {
            size: 27,
            resolution: "4K",
          },
        },
      };

      const request = createRequest(
        JSON.stringify(input)
      );

      await expect(
        parseJsonBody(request)
      ).resolves.toEqual(input);
    });

    it.each([
      ["empty object", "{}", {}],
      ["empty array", "[]", []],
      ["JSON array", "[1,2,3]", [1, 2, 3]],
      ["JSON null", "null", null],
      ["JSON string", '"OrderFlow"', "OrderFlow"],
      ["JSON number", "799", 799],
      ["JSON decimal", "799.99", 799.99],
      ["JSON true", "true", true],
      ["JSON false", "false", false],
      ["JSON zero", "0", 0],
    ])("should parse %s", async (_label, body, expected) => {
      const request = createRequest(body);

      await expect(
        parseJsonBody(request)
      ).resolves.toEqual(expected);
    });

    it("should parse JSON containing whitespace", async () => {
      const request = createRequest(
        '  \n { "name": "Monitor" } \n  '
      );

      await expect(
        parseJsonBody(request)
      ).resolves.toEqual({
        name: "Monitor",
      });
    });
  });

  describe("Malformed JSON request bodies", () => {
    it.each([
      ["empty body", ""],
      ["whitespace-only body", "   "],
      ["missing closing brace", '{"name":"Monitor"'],
      ["missing closing bracket", "[1,2,3"],
      ["trailing comma", '{"name":"Monitor",}'],
      ["unquoted property name", '{name:"Monitor"}'],
      ["single-quoted string", "{'name':'Monitor'}"],
      ["plain text", "Invalid JSON"],
      ["undefined value", "undefined"],
      ["invalid boolean", "True"],
      ["multiple JSON objects", "{}{}"],
      ["invalid number", "NaN"],
    ])("should reject %s", async (_label, body) => {
      const request = createRequest(body);

      await expect(
        parseJsonBody(request)
      ).rejects.toBeInstanceOf(ValidationError);
    });

    it("should reject a request without a body", async () => {
      const request = createRequest();

      await expect(
        parseJsonBody(request)
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("Standardized JSON error contract", () => {
    it("should return the INVALID_JSON error code", async () => {
      const request = createRequest("{invalid}");

      await expect(
        parseJsonBody(request)
      ).rejects.toMatchObject({
        code: "INVALID_JSON",
      });
    });

    it("should return HTTP status code 400", async () => {
      const request = createRequest("{invalid}");

      await expect(
        parseJsonBody(request)
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it("should return the standardized error message", async () => {
      const request = createRequest("{invalid}");

      await expect(
        parseJsonBody(request)
      ).rejects.toThrow(
        "Request body contains invalid JSON"
      );
    });

    it("should inherit from AppError", async () => {
      const request = createRequest("{invalid}");

      await expect(
        parseJsonBody(request)
      ).rejects.toBeInstanceOf(AppError);
    });

    it("should classify invalid JSON as an operational error", async () => {
      const request = createRequest("{invalid}");

      await expect(
        parseJsonBody(request)
      ).rejects.toMatchObject({
        isOperational: true,
      });
    });
  });

  describe("Unexpected request parsing errors", () => {
    it("should rethrow a non-syntax error unchanged", async () => {
      const request = createRequest("{}");

      const originalError = new TypeError(
        "Request body could not be read"
      );

      vi.spyOn(request, "json").mockRejectedValue(
        originalError
      );

      await expect(
        parseJsonBody(request)
      ).rejects.toBe(originalError);
    });

    it("should rethrow an unexpected generic error", async () => {
      const request = createRequest("{}");

      const originalError = new Error(
        "Unexpected parsing failure"
      );

      vi.spyOn(request, "json").mockRejectedValue(
        originalError
      );

      await expect(
        parseJsonBody(request)
      ).rejects.toBe(originalError);
    });

    it("should not classify a consumed body as invalid JSON", async () => {
      const request = createRequest("{}");

      await request.json();

      await expect(
        parseJsonBody(request)
      ).rejects.toBeInstanceOf(TypeError);
    });

    it("should convert a SyntaxError into ValidationError", async () => {
      const request = createRequest("{}");

      vi.spyOn(request, "json").mockRejectedValue(
        new SyntaxError("Unexpected token")
      );

      await expect(
        parseJsonBody(request)
      ).rejects.toMatchObject({
        name: "ValidationError",
        code: "INVALID_JSON",
        statusCode: 400,
        message: "Request body contains invalid JSON",
      });
    });
  });
});
