
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma";
import { Prisma } from "../generated/prisma/client";
import type { Product as DatabaseProduct } from "../generated/prisma/client";
import type { Product } from "../types/product";

type ProductInput = Omit<Product, "id">;

// Convert database records into API-compatible products
function serializeProduct(product: DatabaseProduct): Product {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    category: product.category,
    price: product.price.toNumber(),
    currency: product.currency,
    stock: product.stock,
  };
}

// Check whether a database record was not found
function isProductNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

// GET - Fetch all products
export async function getAllProducts(): Promise<Product[]> {
  const products = await prisma.product.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return products.map(serializeProduct);
}

// GET - Fetch a product by ID
export async function getProductById(
  id: string
): Promise<Product | undefined> {
  const product = await prisma.product.findUnique({
    where: {
      id,
    },
  });

  return product ? serializeProduct(product) : undefined;
}

// POST - Create a new product
export async function createProduct(
  data: ProductInput
): Promise<Product> {
  const product = await prisma.product.create({
    data: {
      ...data,
      id: `PRD-${randomUUID()}`,
    },
  });

  return serializeProduct(product);
}

// PUT - Update an existing product
export async function updateProduct(
  id: string,
  data: ProductInput
): Promise<Product | undefined> {
  try {
    const product = await prisma.product.update({
      where: {
        id,
      },
      data,
    });

    return serializeProduct(product);
  } catch (error) {
    if (isProductNotFound(error)) {
      return undefined;
    }

    throw error;
  }
}

// DELETE - Remove an existing product
export async function deleteProduct(
  id: string
): Promise<boolean> {
  try {
    await prisma.product.delete({
      where: {
        id,
      },
    });

    return true;
  } catch (error) {
    if (isProductNotFound(error)) {
      return false;
    }

    throw error;
  }
}
