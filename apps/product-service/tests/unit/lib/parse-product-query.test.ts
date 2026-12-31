
import { describe, it, expect } from "vitest";

import { parseProductQuery } from "../../../src/lib/parse-product-query";

import { ValidationError } from "../../../src/errors/validation-error";

describe("parseProductQuery", () => {
  describe("Successful query parsing", () => {
    it("should return default query values", () => {
      const result = parseProductQuery(
        new URLSearchParams()
      );

      expect(result).toEqual({
        sortBy: "id",
        sortOrder: "asc",
        page: 1,
        limit: 10,
      });
    });

    it("should convert numeric parameters into numbers", () => {
      const result = parseProductQuery(
        new URLSearchParams(
          "minPrice=1000&maxPrice=5000&page=2&limit=5"
        )
      );

      expect(result.minPrice).toBe(1000);
      expect(result.maxPrice).toBe(5000);
      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
    });

    it("should convert true stock availability into a boolean", () => {
      const result = parseProductQuery(
        new URLSearchParams("inStock=true")
      );

      expect(result.inStock).toBe(true);
    });

    it("should convert false stock availability into a boolean", () => {
      const result = parseProductQuery(
        new URLSearchParams("inStock=false")
      );

      expect(result.inStock).toBe(false);
    });

    it("should trim search and category values", () => {
      const result = parseProductQuery(
        new URLSearchParams({
          search: "  wireless  ",
          category: "  Electronics  ",
        })
      );

      expect(result.search).toBe("wireless");
      expect(result.category).toBe("Electronics");
    });
  });

  describe("Query validation errors", () => {
    it.each([
      [
        "page=0",
        "Page must be a positive integer",
      ],
      [
        "limit=101",
        "Limit must be an integer between 1 and 100",
      ],
      [
        "minPrice=-100",
        "minPrice must be a valid non-negative price",
      ],
      [
        "minPrice=5000&maxPrice=1000",
        "minPrice cannot exceed maxPrice",
      ],
      [
        "inStock=yes",
        "inStock must be true or false",
      ],
      [
        "sortBy=unknown",
        "Invalid sortBy field",
      ],
      [
        "sortOrder=random",
        "sortOrder must be asc or desc",
      ],
      [
        "unknown=value",
        "Unsupported or duplicate query parameter",
      ],
      [
        "page=1&page=2",
        "Unsupported or duplicate query parameter",
      ],
    ])("should throw a validation error for %s", (query, message) => {
      const execute = () =>
        parseProductQuery(new URLSearchParams(query));

      expect(execute).toThrow(ValidationError);

      expect(execute).toThrow(message);

      expect(execute).toThrow(
        expect.objectContaining({
          code: "INVALID_QUERY_PARAMETERS",
          message,
        })
      );
    });
  });
});
