
import { describe, it, expect } from "vitest";

import { updateProductSchema } from "../../../src/validators/product-schema";

const validProduct = {
  name: "Gaming Monitor",
  description: "27-inch gaming monitor",
  category: "Electronics",
  price: 14999.99,
  currency: "INR",
  stock: 10,
};

describe("updateProductSchema", () => {
  describe("Valid update requests", () => {
    it("should accept a complete product update", () => {
      const result = updateProductSchema.safeParse(validProduct);

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data).toEqual(validProduct);
      }
    });

    it("should accept updated price and stock", () => {
      const updatedProduct = {
        ...validProduct,
        price: 12999.99,
        stock: 25,
      };

      const result = updateProductSchema.parse(updatedProduct);

      expect(result.price).toBe(12999.99);
      expect(result.stock).toBe(25);
    });

    it("should accept an out-of-stock product", () => {
      const result = updateProductSchema.parse({
        ...validProduct,
        stock: 0,
      });

      expect(result.stock).toBe(0);
    });

    it("should accept a category change", () => {
      const result = updateProductSchema.parse({
        ...validProduct,
        category: "Accessories",
      });

      expect(result.category).toBe("Accessories");
    });

    it("should trim updated text fields", () => {
      const result = updateProductSchema.parse({
        ...validProduct,
        name: "  Updated Monitor  ",
        description: "  Updated description  ",
        category: "  Electronics  ",
      });

      expect(result.name).toBe("Updated Monitor");
      expect(result.description).toBe("Updated description");
      expect(result.category).toBe("Electronics");
    });
  });

  describe("Incomplete update requests", () => {
    it("should reject an empty update body", () => {
      const result = updateProductSchema.safeParse({});

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues).toHaveLength(6);
      }
    });

    it("should reject a price-only update", () => {
      const result = updateProductSchema.safeParse({
        price: 999,
      });

      expect(result.success).toBe(false);
    });

    it("should reject a stock-only update", () => {
      const result = updateProductSchema.safeParse({
        stock: 20,
      });

      expect(result.success).toBe(false);
    });

    it.each([
      "name",
      "description",
      "category",
      "price",
      "currency",
      "stock",
    ] as const)("should reject an update without %s", (field) => {
      const input: Partial<typeof validProduct> = {
        ...validProduct,
      };

      delete input[field];

      const result = updateProductSchema.safeParse(input);

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(
          result.error.issues.some(
            (issue) => issue.path[0] === field
          )
        ).toBe(true);
      }
    });
  });

  describe("Invalid update requests", () => {
    it.each([
      ["negative price", "price", -100],
      ["fractional stock", "stock", 2.5],
      ["invalid currency", "currency", "inr"],
      ["empty name", "name", ""],
      ["negative stock", "stock", -1],
      ["excessive price precision", "price", 99.999],
    ])("should reject %s", (_label, field, value) => {
      const result = updateProductSchema.safeParse({
        ...validProduct,
        [field]: value,
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(
          result.error.issues.some(
            (issue) => issue.path[0] === field
          )
        ).toBe(true);
      }
    });

    it("should reject a null request body", () => {
      const result = updateProductSchema.safeParse(null);

      expect(result.success).toBe(false);
    });

    it("should reject an array request body", () => {
      const result = updateProductSchema.safeParse([]);

      expect(result.success).toBe(false);
    });
  });

  describe("Unexpected fields", () => {
    it("should strip an unexpected product ID", () => {
      const result = updateProductSchema.parse({
        ...validProduct,
        id: "PRD-999",
      });

      expect(result).not.toHaveProperty("id");
      expect(result).toEqual(validProduct);
    });

    it("should strip unknown properties", () => {
      const result = updateProductSchema.parse({
        ...validProduct,
        unexpectedField: "unexpected value",
      });

      expect(result).not.toHaveProperty("unexpectedField");
      expect(result).toEqual(validProduct);
    });
  });
});
