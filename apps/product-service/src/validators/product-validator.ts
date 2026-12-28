
import type { Product } from "../types/product";

type ProductInput = Omit<Product, "id">;

type ValidationResult =
  | {
      success: true;
      data: ProductInput;
    }
  | {
      success: false;
      message: string;
    };

export function validateProduct(
  body: unknown
): ValidationResult {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return {
      success: false,
      message: "Invalid request body",
    };
  }

  const {
    name,
    description,
    category,
    price,
    currency,
    stock,
  } = body as Record<string, unknown>;

  // Validate product name
  if (typeof name !== "string" || !name.trim()) {
    return {
      success: false,
      message: "Name is required",
    };
  }

  if (name.trim().length > 150) {
    return {
      success: false,
      message: "Name must not exceed 150 characters",
    };
  }

  // Validate description
  if (
    typeof description !== "string" ||
    !description.trim()
  ) {
    return {
      success: false,
      message: "Description is required",
    };
  }

  // Validate category
  if (
    typeof category !== "string" ||
    !category.trim()
  ) {
    return {
      success: false,
      message: "Category is required",
    };
  }

  if (category.trim().length > 100) {
    return {
      success: false,
      message: "Category must not exceed 100 characters",
    };
  }

  // Validate price
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    return {
      success: false,
      message: "Price must be a non-negative number",
    };
  }

  if (price > 9999999999.99) {
    return {
      success: false,
      message: "Price exceeds the maximum allowed value",
    };
  }

  if (Number(price.toFixed(2)) !== price) {
    return {
      success: false,
      message: "Price must have at most two decimal places",
    };
  }

  // Validate currency
  if (
    typeof currency !== "string" ||
    !/^[A-Z]{3}$/.test(currency)
  ) {
    return {
      success: false,
      message: "Currency must be a three-letter uppercase code",
    };
  }

  // Validate stock
  if (
    typeof stock !== "number" ||
    !Number.isInteger(stock) ||
    stock < 0
  ) {
    return {
      success: false,
      message: "Stock must be a non-negative integer",
    };
  }

  if (stock > 2147483647) {
    return {
      success: false,
      message: "Stock exceeds the maximum allowed value",
    };
  }

  return {
    success: true,
    data: {
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      price,
      currency,
      stock,
    },
  };
}
