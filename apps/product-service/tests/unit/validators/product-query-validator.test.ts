
import { describe, it, expect } from "vitest";

import { validateProductQuery } from "../../../src/validators/product-query-validator";

describe("validateProductQuery", () => {
  describe("Default query parameters", () => {
    it("should return default query values", () => {
      const result = validateProductQuery(
        new URLSearchParams()
      );

      expect(result).toEqual({
        success: true,
        data: {
          sortBy: "id",
          sortOrder: "asc",
          page: 1,
          limit: 10,
        },
      });
    });
  });

  describe("Valid query parameters", () => {
    it.each([
      ["search=wireless", "search", "wireless"],
      ["search=%20mouse%20", "search", "mouse"],
      ["category=Electronics", "category", "Electronics"],
      ["category=%20Accessories%20", "category", "Accessories"],
      ["minPrice=1000", "minPrice", 1000],
      ["maxPrice=5000", "maxPrice", 5000],
      ["minPrice=0", "minPrice", 0],
      ["maxPrice=9999999999.99", "maxPrice", 9999999999.99],
      ["minPrice=799.99", "minPrice", 799.99],
      ["inStock=true", "inStock", true],
      ["inStock=false", "inStock", false],
      ["sortBy=id", "sortBy", "id"],
      ["sortBy=name", "sortBy", "name"],
      ["sortBy=category", "sortBy", "category"],
      ["sortBy=price", "sortBy", "price"],
      ["sortBy=stock", "sortBy", "stock"],
      ["sortBy=createdAt", "sortBy", "createdAt"],
      ["sortOrder=asc", "sortOrder", "asc"],
      ["sortOrder=desc", "sortOrder", "desc"],
      ["page=2", "page", 2],
      ["limit=1", "limit", 1],
      ["limit=100", "limit", 100],
    ])("should accept %s", (query, field, expected) => {
      const result = validateProductQuery(
        new URLSearchParams(query)
      );

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data).toHaveProperty(
          field,
          expected
        );
      }
    });

    it("should accept equal minimum and maximum prices", () => {
      const result = validateProductQuery(
        new URLSearchParams(
          "minPrice=1000&maxPrice=1000"
        )
      );

      expect(result.success).toBe(true);
    });

    it("should accept all supported parameters together", () => {
      const params = new URLSearchParams({
        search: "wireless",
        category: "Electronics",
        minPrice: "500",
        maxPrice: "5000",
        inStock: "true",
        sortBy: "price",
        sortOrder: "desc",
        page: "2",
        limit: "5",
      });

      const result = validateProductQuery(params);

      expect(result).toEqual({
        success: true,
        data: {
          search: "wireless",
          category: "Electronics",
          minPrice: 500,
          maxPrice: 5000,
          inStock: true,
          sortBy: "price",
          sortOrder: "desc",
          page: 2,
          limit: 5,
        },
      });
    });

    it("should accept maximum allowed search length", () => {
      const result = validateProductQuery(
        new URLSearchParams({
          search: "A".repeat(150),
        })
      );

      expect(result.success).toBe(true);
    });

    it("should accept maximum allowed category length", () => {
      const result = validateProductQuery(
        new URLSearchParams({
          category: "A".repeat(100),
        })
      );

      expect(result.success).toBe(true);
    });

    it("should accept maximum allowed pagination offset", () => {
      const result = validateProductQuery(
        new URLSearchParams(
          "page=2147483648&limit=1"
        )
      );

      expect(result.success).toBe(true);
    });
  });

  describe("Invalid query parameters", () => {
    it.each([
      [
        "search=",
        "Search must contain between 1 and 150 characters",
      ],
      [
        "search=%20%20",
        "Search must contain between 1 and 150 characters",
      ],
      [
        `search=${"A".repeat(151)}`,
        "Search must contain between 1 and 150 characters",
      ],
      [
        "category=",
        "Category must contain between 1 and 100 characters",
      ],
      [
        "category=%20%20",
        "Category must contain between 1 and 100 characters",
      ],
      [
        `category=${"A".repeat(101)}`,
        "Category must contain between 1 and 100 characters",
      ],
      [
        "minPrice=-100",
        "minPrice must be a valid non-negative price",
      ],
      [
        "minPrice=abc",
        "minPrice must be a valid non-negative price",
      ],
      [
        "minPrice=10.123",
        "minPrice must be a valid non-negative price",
      ],
      [
        "minPrice=10000000000",
        "minPrice must be a valid non-negative price",
      ],
      [
        "minPrice=Infinity",
        "minPrice must be a valid non-negative price",
      ],
      [
        "maxPrice=-100",
        "maxPrice must be a valid non-negative price",
      ],
      [
        "maxPrice=abc",
        "maxPrice must be a valid non-negative price",
      ],
      [
        "maxPrice=10.123",
        "maxPrice must be a valid non-negative price",
      ],
      [
        "maxPrice=10000000000",
        "maxPrice must be a valid non-negative price",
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
        "inStock=TRUE",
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
        "page=0",
        "Page must be a positive integer",
      ],
      [
        "page=-1",
        "Page must be a positive integer",
      ],
      [
        "page=1.5",
        "Page must be a positive integer",
      ],
      [
        "page=abc",
        "Page must be a positive integer",
      ],
      [
        "page=9007199254740992",
        "Page must be a positive integer",
      ],
      [
        "limit=0",
        "Limit must be an integer between 1 and 100",
      ],
      [
        "limit=101",
        "Limit must be an integer between 1 and 100",
      ],
      [
        "limit=1.5",
        "Limit must be an integer between 1 and 100",
      ],
      [
        "limit=abc",
        "Limit must be an integer between 1 and 100",
      ],
      [
        "unknown=value",
        "Unsupported query parameter: unknown",
      ],
      [
        "page=1&page=2",
        "Duplicate query parameter: page",
      ],
      [
        "search=mouse&search=keyboard",
        "Duplicate query parameter: search",
      ],
      [
        "page=2147483649&limit=1",
        "Pagination offset exceeds the allowed range",
      ],
      [
        "page=2147483647&limit=100",
        "Pagination offset exceeds the allowed range",
      ],
    ])("should reject %s", (query, message) => {
      const result = validateProductQuery(
        new URLSearchParams(query)
      );

      expect(result).toEqual({
        success: false,
        message,
      });
    });
  });
});
