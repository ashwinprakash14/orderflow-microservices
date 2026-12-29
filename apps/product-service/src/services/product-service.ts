
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma";
import { Prisma } from "../generated/prisma/client";
import type { Product as DatabaseProduct } from "../generated/prisma/client";
import type { Product } from "../types/product";
import type {
  ProductQuery,
  PaginationMetadata,
  ProductQueryResult,
} from "../types/product-query";

type ProductInput = Omit<Product, "id">;



export function buildProductWhere(
  query: ProductQuery
): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  // Case-insensitive search by name and description
  if (query.search !== undefined) {
    where.OR = [
      {
        name: {
          contains: query.search,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: query.search,
          mode: "insensitive",
        },
      },
    ];
  }

  // Case-insensitive category filtering
  if (query.category !== undefined) {
    where.category = {
      equals: query.category,
      mode: "insensitive",
    };
  }

  // Minimum and maximum price filtering
  if (
    query.minPrice !== undefined ||
    query.maxPrice !== undefined
  ) {
    where.price = {
      ...(query.minPrice !== undefined
        ? { gte: query.minPrice }
        : {}),
      ...(query.maxPrice !== undefined
        ? { lte: query.maxPrice }
        : {}),
    };
  }

  // Stock availability filtering
if (query.inStock !== undefined) {
  where.stock = query.inStock
    ? { gt: 0 }
    : { equals: 0 };
}

return where;
}


// Build dynamic product sorting conditions
export function buildProductOrderBy(
  query: ProductQuery
): Prisma.ProductOrderByWithRelationInput[] {
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    {
      [query.sortBy]: query.sortOrder,
    },
  ];

  // Ensure deterministic sorting when values are equal
  if (query.sortBy !== "id") {
    orderBy.push({
      id: "asc",
    });
  }

  return orderBy;
}


// Build offset-based pagination parameters
export function buildProductPagination(
  query: ProductQuery
): { skip: number; take: number } {
  const skip = (query.page - 1) * query.limit;

  return {
    skip,
    take: query.limit,
  };
}



// Build pagination response metadata
export function buildPaginationMetadata(
  query: ProductQuery,
  totalProducts: number
): PaginationMetadata {
  const totalPages = Math.ceil(
    totalProducts / query.limit
  );

  return {
    page: query.page,
    limit: query.limit,
    totalProducts,
    totalPages,
    hasNextPage: query.page < totalPages,
    hasPreviousPage: query.page > 1,
  };
}


// Convert database rec
// ords into API-compatible products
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



// GET - Search, filter, sort and paginate products
export async function queryProducts(
  query: ProductQuery
): Promise<ProductQueryResult> {
  // Build query conditions
  const where = buildProductWhere(query);
  const orderBy = buildProductOrderBy(query);
  const { skip, take } = buildProductPagination(query);

  // Retrieve products and total count
  const [products, totalProducts] =
    await prisma.$transaction(
      [
        prisma.product.findMany({
          where,
          orderBy,
          skip,
          take,
        }),

        prisma.product.count({
          where,
        }),
      ],
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
      }
    );

  // Convert database records into API-compatible products
  const data = products.map(serializeProduct);

  // Build pagination metadata
  const pagination = buildPaginationMetadata(
    query,
    totalProducts
  );

  return {
    count: data.length,
    pagination,
    data,
  };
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
