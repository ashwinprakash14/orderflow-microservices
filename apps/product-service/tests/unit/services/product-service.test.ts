
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Prisma } from "../../../src/generated/prisma/client";

import type {
  ProductQuery,
} from "../../../src/types/product-query";

import {
  prismaMock,
  resetPrismaMock,
} from "../../helpers/prisma-mock";

import {
  sampleProduct,
  sampleProductInput,
  createDatabaseProduct,
  createApiProduct,
} from "../../helpers/product-fixtures";

vi.mock("../../../src/lib/prisma", async () => {
  const { prismaMock } = await import(
    "../../helpers/prisma-mock"
  );

  return {
    prisma: prismaMock,
  };
});

import {
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  queryProducts,
} from "../../../src/services/product-service";

function createPrismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(
    "Simulated Prisma error",
    {
      code,
      clientVersion: "7.10.1",
    }
  );
}

function createQuery(
  overrides: Partial<ProductQuery> = {}
): ProductQuery {
  return {
    sortBy: "id",
    sortOrder: "asc",
    page: 1,
    limit: 10,
    ...overrides,
  };
}

describe("Product service", () => {
  beforeEach(() => {
    resetPrismaMock();
  });

  describe("getProductById", () => {
    it("returns an existing product", async () => {
      prismaMock.product.findUnique.mockResolvedValue(
        createDatabaseProduct()
      );

      const result = await getProductById(
        sampleProduct.id
      );

      expect(result).toEqual(sampleProduct);
    });

    it("queries the correct product ID", async () => {
      prismaMock.product.findUnique
        .mockResolvedValue(null);

      await getProductById("PRD-TEST-002");

      expect(prismaMock.product.findUnique)
        .toHaveBeenCalledExactlyOnceWith({
          where: {
            id: "PRD-TEST-002",
          },
        });
    });

    it("returns undefined for missing products", async () => {
      prismaMock.product.findUnique
        .mockResolvedValue(null);

      const result = await getProductById(
        "PRD-NONEXISTENT"
      );

      expect(result).toBeUndefined();
    });

    it("serializes Decimal prices into numbers", async () => {
      prismaMock.product.findUnique.mockResolvedValue(
        createDatabaseProduct({
          price: new Prisma.Decimal("999.99"),
        })
      );

      const result = await getProductById(
        sampleProduct.id
      );

      expect(result?.price).toBe(999.99);
      expect(typeof result?.price).toBe("number");
    });

    it("excludes database timestamps from API products", async () => {
      prismaMock.product.findUnique.mockResolvedValue(
        createDatabaseProduct()
      );

      const result = await getProductById(
        sampleProduct.id
      );

      expect(result).not.toHaveProperty("createdAt");
      expect(result).not.toHaveProperty("updatedAt");
    });

    it("propagates unexpected database errors", async () => {
      const error = new Error("Database failure");

      prismaMock.product.findUnique
        .mockRejectedValue(error);

      await expect(
        getProductById(sampleProduct.id)
      ).rejects.toBe(error);
    });
  });

  describe("createProduct", () => {
    it("creates and returns a product", async () => {
      prismaMock.product.create.mockResolvedValue(
        createDatabaseProduct()
      );

      const result = await createProduct(
        sampleProductInput
      );

      expect(result).toEqual(sampleProduct);
    });

    it("passes product input to Prisma", async () => {
      prismaMock.product.create.mockResolvedValue(
        createDatabaseProduct()
      );

      await createProduct(sampleProductInput);

      expect(prismaMock.product.create)
        .toHaveBeenCalledExactlyOnceWith({
          data: {
            ...sampleProductInput,
            id: expect.any(String),
          },
        });
    });

    it("generates a valid product UUID", async () => {
      prismaMock.product.create.mockImplementation(
        async ({ data }) =>
          createDatabaseProduct({
            id: data.id,
          })
      );

      const result = await createProduct(
        sampleProductInput
      );

      expect(result.id).toMatch(
        /^PRD-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it("generates unique IDs for separate products", async () => {
      prismaMock.product.create.mockImplementation(
        async ({ data }) =>
          createDatabaseProduct({
            id: data.id,
          })
      );

      const first = await createProduct(
        sampleProductInput
      );

      const second = await createProduct(
        sampleProductInput
      );

      expect(first.id).not.toBe(second.id);
    });

    it("does not mutate the original input", async () => {
      const input = { ...sampleProductInput };
      const original = { ...input };

      prismaMock.product.create.mockResolvedValue(
        createDatabaseProduct()
      );

      await createProduct(input);

      expect(input).toEqual(original);
      expect(input).not.toHaveProperty("id");
    });

    it("serializes the created product price", async () => {
      prismaMock.product.create.mockResolvedValue(
        createDatabaseProduct({
          price: new Prisma.Decimal("1999.50"),
        })
      );

      const result = await createProduct({
        ...sampleProductInput,
        price: 1999.5,
      });

      expect(result.price).toBe(1999.5);
    });

    it("propagates unique constraint errors", async () => {
      const error = createPrismaError("P2002");

      prismaMock.product.create
        .mockRejectedValue(error);

      await expect(
        createProduct(sampleProductInput)
      ).rejects.toBe(error);
    });

    it("propagates unexpected creation failures", async () => {
      const error = new Error("Creation failed");

      prismaMock.product.create
        .mockRejectedValue(error);

      await expect(
        createProduct(sampleProductInput)
      ).rejects.toBe(error);
    });
  });

  describe("updateProduct", () => {
    const updatedInput = {
      ...sampleProductInput,
      price: 12999,
      stock: 20,
    };

    it("returns the updated product", async () => {
      prismaMock.product.update.mockResolvedValue(
        createDatabaseProduct({
          price: new Prisma.Decimal("12999"),
          stock: 20,
        })
      );

      const result = await updateProduct(
        sampleProduct.id,
        updatedInput
      );

      expect(result).toEqual(
        createApiProduct({
          price: 12999,
          stock: 20,
        })
      );
    });

    it("passes the correct ID and update data", async () => {
      prismaMock.product.update.mockResolvedValue(
        createDatabaseProduct()
      );

      await updateProduct(
        sampleProduct.id,
        updatedInput
      );

      expect(prismaMock.product.update)
        .toHaveBeenCalledExactlyOnceWith({
          where: {
            id: sampleProduct.id,
          },
          data: updatedInput,
        });
    });

    it("returns undefined for Prisma P2025", async () => {
      prismaMock.product.update.mockRejectedValue(
        createPrismaError("P2025")
      );

      const result = await updateProduct(
        "PRD-NONEXISTENT",
        updatedInput
      );

      expect(result).toBeUndefined();
    });

    it("propagates other Prisma errors", async () => {
      const error = createPrismaError("P2002");

      prismaMock.product.update
        .mockRejectedValue(error);

      await expect(
        updateProduct(
          sampleProduct.id,
          updatedInput
        )
      ).rejects.toBe(error);
    });

    it("propagates unexpected update failures", async () => {
      const error = new Error("Update failed");

      prismaMock.product.update
        .mockRejectedValue(error);

      await expect(
        updateProduct(
          sampleProduct.id,
          updatedInput
        )
      ).rejects.toBe(error);
    });

    it("does not mutate the supplied update data", async () => {
      const input = { ...updatedInput };
      const original = { ...input };

      prismaMock.product.update.mockResolvedValue(
        createDatabaseProduct()
      );

      await updateProduct(
        sampleProduct.id,
        input
      );

      expect(input).toEqual(original);
    });
  });

  describe("deleteProduct", () => {
    it("returns true after successful deletion", async () => {
      prismaMock.product.delete.mockResolvedValue(
        createDatabaseProduct()
      );

      const result = await deleteProduct(
        sampleProduct.id
      );

      expect(result).toBe(true);
    });

    it("deletes the correct product ID", async () => {
      prismaMock.product.delete.mockResolvedValue(
        createDatabaseProduct()
      );

      await deleteProduct(sampleProduct.id);

      expect(prismaMock.product.delete)
        .toHaveBeenCalledExactlyOnceWith({
          where: {
            id: sampleProduct.id,
          },
        });
    });

    it("returns false for Prisma P2025", async () => {
      prismaMock.product.delete.mockRejectedValue(
        createPrismaError("P2025")
      );

      const result = await deleteProduct(
        "PRD-NONEXISTENT"
      );

      expect(result).toBe(false);
    });

    it("propagates other Prisma errors", async () => {
      const error = createPrismaError("P2003");

      prismaMock.product.delete
        .mockRejectedValue(error);

      await expect(
        deleteProduct(sampleProduct.id)
      ).rejects.toBe(error);
    });

    it("propagates unexpected deletion failures", async () => {
      const error = new Error("Deletion failed");

      prismaMock.product.delete
        .mockRejectedValue(error);

      await expect(
        deleteProduct(sampleProduct.id)
      ).rejects.toBe(error);
    });
  });

  describe("queryProducts", () => {
    function mockQueryResult(
      products: ReturnType<
        typeof createDatabaseProduct
      >[],
      total: number
    ) {
      prismaMock.product.findMany
        .mockResolvedValue(products);

      prismaMock.product.count
        .mockResolvedValue(total);

      prismaMock.$transaction.mockImplementation(
        async (operations: Promise<unknown>[]) =>
          Promise.all(operations)
      );
    }

    it("returns products and pagination metadata", async () => {
      mockQueryResult(
        [createDatabaseProduct()],
        1
      );

      const result = await queryProducts(
        createQuery()
      );

      expect(result).toEqual({
        count: 1,
        pagination: {
          page: 1,
          limit: 10,
          totalProducts: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        data: [sampleProduct],
      });
    });

    it("passes default query options to Prisma", async () => {
      mockQueryResult([], 0);

      await queryProducts(createQuery());

      expect(prismaMock.product.findMany)
        .toHaveBeenCalledExactlyOnceWith({
          where: {},
          orderBy: [{ id: "asc" }],
          skip: 0,
          take: 10,
        });
    });

    it("uses identical filters for retrieval and count", async () => {
      mockQueryResult([], 0);

      await queryProducts(
        createQuery({
          category: "Electronics",
          minPrice: 500,
          inStock: true,
        })
      );

      const expectedWhere = {
        category: {
          equals: "Electronics",
          mode: "insensitive",
        },
        price: {
          gte: 500,
        },
        stock: {
          gt: 0,
        },
      };

      expect(prismaMock.product.findMany)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            where: expectedWhere,
          })
        );

      expect(prismaMock.product.count)
        .toHaveBeenCalledExactlyOnceWith({
          where: expectedWhere,
        });
    });

    it("passes sorting and pagination options", async () => {
      mockQueryResult([], 0);

      await queryProducts(
        createQuery({
          page: 3,
          limit: 5,
          sortBy: "price",
          sortOrder: "desc",
        })
      );

      expect(prismaMock.product.findMany)
        .toHaveBeenCalledWith({
          where: {},
          orderBy: [
            { price: "desc" },
            { id: "asc" },
          ],
          skip: 10,
          take: 5,
        });
    });

    it("requests RepeatableRead transaction isolation", async () => {
      mockQueryResult([], 0);

      await queryProducts(createQuery());

      expect(prismaMock.$transaction)
        .toHaveBeenCalledExactlyOnceWith(
          expect.arrayContaining([
            expect.any(Promise),
            expect.any(Promise),
          ]),
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel
                .RepeatableRead,
          }
        );
    });

    it("returns empty results when no products match", async () => {
      mockQueryResult([], 0);

      const result = await queryProducts(
        createQuery()
      );

      expect(result.count).toBe(0);
      expect(result.data).toEqual([]);
      expect(result.pagination.totalPages).toBe(0);
      expect(result.pagination.hasNextPage)
        .toBe(false);
    });

    it("distinguishes page count from total product count", async () => {
      mockQueryResult(
        [
          createDatabaseProduct(),
          createDatabaseProduct({
            id: "PRD-TEST-002",
          }),
        ],
        25
      );

      const result = await queryProducts(
        createQuery({
          page: 2,
          limit: 2,
        })
      );

      expect(result.count).toBe(2);
      expect(result.pagination.totalProducts)
        .toBe(25);

      expect(result.pagination.totalPages)
        .toBe(13);

      expect(result.pagination.hasNextPage)
        .toBe(true);

      expect(result.pagination.hasPreviousPage)
        .toBe(true);
    });

    it("handles out-of-range pages", async () => {
      mockQueryResult([], 5);

      const result = await queryProducts(
        createQuery({
          page: 10,
          limit: 2,
        })
      );

      expect(result.count).toBe(0);
      expect(result.data).toEqual([]);
      expect(result.pagination.totalProducts)
        .toBe(5);

      expect(result.pagination.totalPages)
        .toBe(3);

      expect(result.pagination.hasNextPage)
        .toBe(false);
    });

    it("serializes every returned product price", async () => {
      mockQueryResult(
        [
          createDatabaseProduct({
            price: new Prisma.Decimal("100.25"),
          }),
          createDatabaseProduct({
            id: "PRD-TEST-002",
            price: new Prisma.Decimal("200.50"),
          }),
        ],
        2
      );

      const result = await queryProducts(
        createQuery()
      );

      expect(
        result.data.map((product) => product.price)
      ).toEqual([100.25, 200.5]);
    });

    it("propagates transaction failures", async () => {
      const error = createPrismaError("P1001");

      prismaMock.product.findMany
        .mockResolvedValue([]);

      prismaMock.product.count
        .mockResolvedValue(0);

      prismaMock.$transaction
        .mockRejectedValue(error);

      await expect(
        queryProducts(createQuery())
      ).rejects.toBe(error);
    });
  });
});
