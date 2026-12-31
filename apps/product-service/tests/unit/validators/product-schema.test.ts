
import { describe, it, expect } from "vitest";

import { createProductSchema } from "../../../src/validators/product-schema";

const validProduct = {
  name: "Gaming Monitor",
  description: "27-inch gaming monitor",
  category: "Electronics",
  price: 14999.99,
  currency: "INR",
  stock: 10,
};

describe("createProductSchema", () => {
  describe("Valid product data", () => {
    it("should accept a valid product", () => {
      const result = createProductSchema.safeParse(validProduct);

      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data).toEqual(validProduct);
      }
    });

    it("should accept zero price", () => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        price: 0,
      });

      expect(result.success).toBe(true);
    });

    it("should accept zero stock", () => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        stock: 0,
      });

      expect(result.success).toBe(true);
    });

    it("should accept maximum allowed price", () => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        price: 9999999999.99,
      });

      expect(result.success).toBe(true);
    });

    it("should accept maximum allowed stock", () => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        stock: 2147483647,
      });

      expect(result.success).toBe(true);
    });

    it("should trim whitespace from text fields", () => {
      const result = createProductSchema.parse({
        ...validProduct,
        name: "  Gaming Monitor  ",
        description: "  27-inch gaming monitor  ",
        category: "  Electronics  ",
      });

      expect(result.name).toBe("Gaming Monitor");
      expect(result.description).toBe("27-inch gaming monitor");
      expect(result.category).toBe("Electronics");
    });
  });

  describe("Invalid product data", () => {
    it.each([
      ["missing name", "name", undefined],
      ["empty name", "name", ""],
      ["whitespace-only name", "name", "   "],
      ["oversized name", "name", "A".repeat(151)],
      ["invalid name type", "name", 123],
      ["missing description", "description", undefined],
      ["empty description", "description", ""],
      ["missing category", "category", undefined],
      ["empty category", "category", ""],
      ["oversized category", "category", "A".repeat(101)],
      ["negative price", "price", -100],
      ["invalid price type", "price", "799"],
      ["excessive decimal precision", "price", 10.123],
      ["price overflow", "price", 10000000000],
      ["infinite price", "price", Infinity],
      ["NaN price", "price", NaN],
      ["lowercase currency", "currency", "inr"],
      ["short currency", "currency", "IN"],
      ["long currency", "currency", "INRR"],
      ["numeric currency", "currency", "123"],
      ["negative stock", "stock", -1],
      ["fractional stock", "stock", 1.5],
      ["stock overflow", "stock", 2147483648],
      ["invalid stock type", "stock", "10"],
    ])("should reject %s", (_label, field, value) => {
      // Arrange
      const input = {
        ...validProduct,
        [field]: value,
      };

      // Act
      const result = createProductSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);

      if (!result.success) {
        expect(
          result.error.issues.some(
            (issue) => issue.path[0] === field
          )
        ).toBe(true);
      }
    });

    it("should report multiple invalid fields", () => {
      const result = createProductSchema.safeParse({
        ...validProduct,
        name: "",
        price: -100,
        currency: "inr",
        stock: -5,
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        const fields = result.error.issues.map(
          (issue) => issue.path[0]
        );

        expect(fields).toEqual(
          expect.arrayContaining([
            "name",
            "price",
            "currency",
            "stock",
          ])
        );
      }
    });
  });
});
