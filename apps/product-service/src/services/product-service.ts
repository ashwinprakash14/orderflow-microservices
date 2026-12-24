
import { randomUUID } from "node:crypto";
import { products } from "../data/products";
import type { Product } from "../types/product";

type ProductInput = Omit<Product, "id">;

// Shared in-memory product storage
const store = globalThis as typeof globalThis & {
  productStore?: Product[];
};

const productStore = (store.productStore ??= [...products]);

// GET - Fetch all products
export function getAllProducts(): Product[] {
  return productStore;
}

// GET - Fetch a product by ID
export function getProductById(id: string): Product | undefined {
  return productStore.find((product) => product.id === id);
}

// POST - Create a new product
export function createProduct(data: ProductInput): Product {
  const newProduct: Product = {
    ...data,
    id: `PRD-${randomUUID()}`,
  };

  productStore.push(newProduct);

  return newProduct;
}

// PUT - Update an existing product
export function updateProduct(
  id: string,
  data: ProductInput
): Product | undefined {
  const index = productStore.findIndex(
    (product) => product.id === id
  );

  if (index === -1) {
    return undefined;
  }

  const updatedProduct: Product = {
    ...data,
    id,
  };

  productStore[index] = updatedProduct;

  return updatedProduct;
}

// DELETE - Remove a product
export function deleteProduct(id: string): boolean {
  const index = productStore.findIndex(
    (product) => product.id === id
  );

  if (index === -1) {
    return false;
  }

  productStore.splice(index, 1);

  return true;
}
