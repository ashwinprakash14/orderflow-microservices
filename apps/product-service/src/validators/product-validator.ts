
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
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return {
      success: false,
      message: "Invalid product data",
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

  if (typeof name !== "string" || !name.trim()) {
    return {
      success: false,
      message: "Product name is required",
    };
  }

  if (
    typeof description !== "string" ||
    !description.trim()
  ) {
    return {
      success: false,
      message: "Product description is required",
    };
  }

  if (
    typeof category !== "string" ||
    !category.trim()
  ) {
    return {
      success: false,
      message: "Product category is required",
    };
  }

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

  if (
    typeof currency !== "string" ||
    !/^[A-Z]{3}$/.test(currency)
  ) {
    return {
      success: false,
      message: "Currency must be a three-letter uppercase code",
    };
  }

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
