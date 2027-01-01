
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { validateSchema } from "../../../src/lib/validate-schema";
import { ValidationError } from "../../../src/errors/validation-error";

import {
  createProductSchema,
  updateProductSchema,
} from "../../../src/validators/product-schema";

const validProduct = {
  name: "Gaming Monitor",
  description: "High-resolution gaming monitor",
  category: "Electronics",
  price: 14999.99,
  currency: "INR",
  stock: 10,
};

function captureValidationError(
  operation: () => unknown
): ValidationError {
  try {
    operation();
  } catch (error) {
    if (error instanceof ValidationError) {
      return error;
    }

    throw error;
  }

  throw new Error("Expected a ValidationError");
}

describe("validateSchema", () => {
  describe("Successful validation", () => {
    it("returns valid string input", () => {
      expect(validateSchema(z.string(), "OrderFlow"))
        .toBe("OrderFlow");
    });

    it("returns valid numeric input", () => {
      expect(validateSchema(z.number(), 100))
        .toBe(100);
    });

    it("returns valid boolean input", () => {
      expect(validateSchema(z.boolean(), false))
        .toBe(false);
    });

    it("returns a validated object", () => {
      const schema = z.object({
        name: z.string(),
        stock: z.number(),
      });

      expect(validateSchema(schema, {
        name: "Mouse",
        stock: 10,
      })).toEqual({
        name: "Mouse",
        stock: 10,
      });
    });

    it("returns transformed schema values", () => {
      const schema = z.string().trim().toUpperCase();

      expect(validateSchema(schema, "  orderflow  "))
        .toBe("ORDERFLOW");
    });

    it("applies schema default values", () => {
      const schema = z.object({
        currency: z.string().default("INR"),
      });

      expect(validateSchema(schema, {}))
        .toEqual({ currency: "INR" });
    });

    it("strips unknown object properties", () => {
      const schema = z.object({
        name: z.string(),
      });

      expect(validateSchema(schema, {
        name: "Mouse",
        unexpected: true,
      })).toEqual({
        name: "Mouse",
      });
    });

    it("returns validated array input", () => {
      expect(validateSchema(
        z.array(z.number()),
        [1, 2, 3]
      )).toEqual([1, 2, 3]);
    });
  });

  describe("Validation error handling", () => {
    it("throws ValidationError for invalid input", () => {
      expect(() => validateSchema(
        z.number(),
        "invalid"
      )).toThrow(ValidationError);
    });

    it("assigns HTTP 400 to validation errors", () => {
      const error = captureValidationError(() =>
        validateSchema(z.number(), "invalid")
      );

      expect(error.statusCode).toBe(400);
    });

    it("assigns the correct application error code", () => {
      const error = captureValidationError(() =>
        validateSchema(z.number(), "invalid")
      );

      expect(error.code).toBe("VALIDATION_ERROR");
    });

    it("returns a standardized error message", () => {
      const error = captureValidationError(() =>
        validateSchema(z.number(), "invalid")
      );

      expect(error.message)
        .toBe("Request validation failed");
    });

    it("marks validation errors as operational", () => {
      const error = captureValidationError(() =>
        validateSchema(z.number(), "invalid")
      );

      expect(error.isOperational).toBe(true);
    });

    it("preserves custom schema error messages", () => {
      const schema = z.object({
        name: z.string().min(1, "Name is required"),
      });

      const error = captureValidationError(() =>
        validateSchema(schema, { name: "" })
      );

      expect(error.details).toEqual([
        {
          field: "name",
          message: "Name is required",
        },
      ]);
    });
  });

  describe("Field-level error details", () => {
    it("includes the invalid field name", () => {
      const schema = z.object({
        price: z.number(),
      });

      const error = captureValidationError(() =>
        validateSchema(schema, { price: "invalid" })
      );

      expect(error.details?.[0].field).toBe("price");
    });

    it("includes multiple invalid fields", () => {
      const schema = z.object({
        name: z.string(),
        price: z.number(),
        stock: z.number(),
      });

      const error = captureValidationError(() =>
        validateSchema(schema, {
          name: 123,
          price: "invalid",
          stock: false,
        })
      );

      expect(error.details).toHaveLength(3);

      expect(error.details?.map(
        (detail) => detail.field
      )).toEqual(
        expect.arrayContaining([
          "name",
          "price",
          "stock",
        ])
      );
    });

    it("uses body for root-level validation errors", () => {
      const error = captureValidationError(() =>
        validateSchema(z.string(), 123)
      );

      expect(error.details?.[0].field).toBe("body");
    });

    it("preserves nested object field paths", () => {
      const schema = z.object({
        product: z.object({
          price: z.number(),
        }),
      });

      const error = captureValidationError(() =>
        validateSchema(schema, {
          product: { price: "invalid" },
        })
      );

      expect(error.details?.[0].field)
        .toBe("product.price");
    });

    it("preserves array index paths", () => {
      const schema = z.object({
        products: z.array(
          z.object({
            price: z.number(),
          })
        ),
      });

      const error = captureValidationError(() =>
        validateSchema(schema, {
          products: [
            { price: 100 },
            { price: "invalid" },
          ],
        })
      );

      expect(error.details?.[0].field)
        .toBe("products.1.price");
    });

    it("includes non-empty field error messages", () => {
      const error = captureValidationError(() =>
        validateSchema(z.number(), "invalid")
      );

      expect(error.details?.[0].message)
        .toEqual(expect.any(String));

      expect(error.details?.[0].message.length)
        .toBeGreaterThan(0);
    });
  });

  describe("Product schema integration", () => {
    it("validates a complete product creation payload", () => {
      expect(validateSchema(
        createProductSchema,
        validProduct
      )).toEqual(validProduct);
    });

    it("validates a complete product update payload", () => {
      const updatedProduct = {
        ...validProduct,
        price: 12999,
        stock: 20,
      };

      expect(validateSchema(
        updateProductSchema,
        updatedProduct
      )).toEqual(updatedProduct);
    });

    it("trims product string fields", () => {
      const result = validateSchema(
        createProductSchema,
        {
          ...validProduct,
          name: "  Gaming Monitor  ",
          category: "  Electronics  ",
        }
      );

      expect(result.name).toBe("Gaming Monitor");
      expect(result.category).toBe("Electronics");
    });

    it("rejects negative product prices", () => {
      const error = captureValidationError(() =>
        validateSchema(createProductSchema, {
          ...validProduct,
          price: -100,
        })
      );

      expect(error.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "price",
          }),
        ])
      );
    });

    it("rejects negative product stock", () => {
      const error = captureValidationError(() =>
        validateSchema(createProductSchema, {
          ...validProduct,
          stock: -5,
        })
      );

      expect(error.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "stock",
          }),
        ])
      );
    });

    it("rejects incomplete PUT payloads", () => {
      expect(() => validateSchema(
        updateProductSchema,
        { price: 100 }
      )).toThrow(ValidationError);
    });

    it("reports multiple invalid product fields", () => {
      const error = captureValidationError(() =>
        validateSchema(createProductSchema, {
          ...validProduct,
          name: "",
          price: -100,
          stock: -5,
          currency: "inr",
        })
      );

      expect(error.details?.map(
        (detail) => detail.field
      )).toEqual(
        expect.arrayContaining([
          "name",
          "price",
          "stock",
          "currency",
        ])
      );
    });

    it("does not mutate the original product payload", () => {
      const input = {
        ...validProduct,
        name: "  Gaming Monitor  ",
      };

      const original = { ...input };

      validateSchema(createProductSchema, input);

      expect(input).toEqual(original);
    });
  });
});

