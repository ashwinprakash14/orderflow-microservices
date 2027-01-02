
import { Prisma } from "../../src/generated/prisma/client";

import type {
  Product as DatabaseProduct,
} from "../../src/generated/prisma/client";

import type {
  Product,
} from "../../src/types/product";

export const sampleProduct: Product = {
  id: "PRD-TEST-001",
  name: "Gaming Monitor",
  description: "High-resolution gaming monitor",
  category: "Electronics",
  price: 14999.99,
  currency: "INR",
  stock: 10,
};

export const sampleProductInput: Omit<Product, "id"> = {
  name: "Gaming Monitor",
  description: "High-resolution gaming monitor",
  category: "Electronics",
  price: 14999.99,
  currency: "INR",
  stock: 10,
};

export function createDatabaseProduct(
  overrides: Partial<DatabaseProduct> = {}
): DatabaseProduct {
  return {
    id: sampleProduct.id,
    name: sampleProduct.name,
    description: sampleProduct.description,
    category: sampleProduct.category,
    price: new Prisma.Decimal(sampleProduct.price),
    currency: sampleProduct.currency,
    stock: sampleProduct.stock,
    createdAt: new Date("2027-01-02T00:00:00.000Z"),
    updatedAt: new Date("2027-01-02T00:00:00.000Z"),
    ...overrides,
  };
}

export function createApiProduct(
  overrides: Partial<Product> = {}
): Product {
  return {
    ...sampleProduct,
    ...overrides,
  };
}
