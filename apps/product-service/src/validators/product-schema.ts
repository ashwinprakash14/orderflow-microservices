import { z } from "zod";

const MAX_PRICE = 9999999999.99;
const MAX_STOCK = 2147483647;

const productFields = {
  name: z
    .string({ error: "Name must be a string" })
    .trim()
    .min(1, "Name is required")
    .max(150, "Name must not exceed 150 characters"),

  description: z
    .string({ error: "Description must be a string" })
    .trim()
    .min(1, "Description is required"),

  category: z
    .string({ error: "Category must be a string" })
    .trim()
    .min(1, "Category is required")
    .max(100, "Category must not exceed 100 characters"),

  price: z
    .number({ error: "Price must be a number" })
    .finite("Price must be a finite number")
    .nonnegative("Price must be a non-negative number")
    .max(MAX_PRICE, "Price exceeds the maximum allowed value")
    .refine(
      (value) => Number(value.toFixed(2)) === value,
      {
        message: "Price must have at most two decimal places",
      }
    ),

  currency: z
    .string({ error: "Currency must be a string" })
    .regex(
      /^[A-Z]{3}$/,
      "Currency must be a three-letter uppercase code"
    ),

  stock: z
    .number({ error: "Stock must be a number" })
    .int("Stock must be an integer")
    .nonnegative("Stock must be a non-negative integer")
    .max(MAX_STOCK, "Stock exceeds the maximum allowed value"),
};

// POST - Product creation schema
export const createProductSchema = z.object(productFields);

// PUT - Complete product update schema
export const updateProductSchema = z.object(productFields);

// Inferred TypeScript input types
export type CreateProductInput = z.infer<
  typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>;