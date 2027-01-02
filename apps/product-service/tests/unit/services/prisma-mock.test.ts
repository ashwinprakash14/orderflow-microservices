
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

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

import { prisma } from "../../../src/lib/prisma";

import {
  getProductById,
} from "../../../src/services/product-service";

describe("Prisma mock testing environment", () => {
  beforeEach(() => {
    resetPrismaMock();
  });

  describe("Mock dependency isolation", () => {
    it("replaces the real Prisma client", () => {
      expect(prisma).toBe(prismaMock);
    });

    it("provides mocked database methods", () => {
      const methods = [
        prismaMock.product.findMany,
        prismaMock.product.count,
        prismaMock.product.findUnique,
        prismaMock.product.create,
        prismaMock.product.update,
        prismaMock.product.delete,
        prismaMock.$transaction,
      ];

      for (const method of methods) {
        expect(vi.isMockFunction(method)).toBe(true);
      }
    });

    it("resets mock call history", () => {
      prismaMock.product.findUnique({
        where: { id: "PRD-TEST-001" },
      });

      expect(prismaMock.product.findUnique)
        .toHaveBeenCalledTimes(1);

      resetPrismaMock();

      expect(prismaMock.product.findUnique)
        .not.toHaveBeenCalled();
    });

    it("resets configured mock implementations", () => {
      prismaMock.product.count.mockReturnValue(5);

      expect(prismaMock.product.count()).toBe(5);

      resetPrismaMock();

      expect(prismaMock.product.count())
        .toBeUndefined();
    });
  });

  describe("Product test fixtures", () => {
    it("creates a valid database product fixture", () => {
      const product = createDatabaseProduct();

      expect(product.id).toBe(sampleProduct.id);
      expect(product.name).toBe(sampleProduct.name);
      expect(product.stock).toBe(sampleProduct.stock);
    });

    it("represents database prices using Decimal", () => {
      const product = createDatabaseProduct();

      expect(product.price.toNumber())
        .toBe(14999.99);
    });

    it("includes database timestamps", () => {
      const product = createDatabaseProduct();

      expect(product.createdAt)
        .toBeInstanceOf(Date);

      expect(product.updatedAt)
        .toBeInstanceOf(Date);
    });

    it("supports database fixture overrides", () => {
      const product = createDatabaseProduct({
        id: "PRD-TEST-002",
        stock: 25,
      });

      expect(product.id).toBe("PRD-TEST-002");
      expect(product.stock).toBe(25);
    });

    it("creates API-compatible product fixtures", () => {
      const product = createApiProduct();

      expect(product).toEqual(sampleProduct);
      expect(typeof product.price).toBe("number");
    });

    it("supports API fixture overrides", () => {
      const product = createApiProduct({
        price: 999,
        stock: 0,
      });

      expect(product.price).toBe(999);
      expect(product.stock).toBe(0);
    });

    it("provides product input without an ID", () => {
      expect(sampleProductInput)
        .not.toHaveProperty("id");

      expect(sampleProductInput.name)
        .toBe(sampleProduct.name);
    });

    it("creates independent fixture objects", () => {
      const first = createApiProduct();
      const second = createApiProduct();

      first.stock = 100;

      expect(second.stock).toBe(10);
      expect(sampleProduct.stock).toBe(10);
    });
  });

  describe("Product service mock integration", () => {
    it("retrieves a product using mocked Prisma", async () => {
      prismaMock.product.findUnique.mockResolvedValue(
        createDatabaseProduct()
      );

      const result = await getProductById(
        sampleProduct.id
      );

      expect(prismaMock.product.findUnique)
        .toHaveBeenCalledTimes(1);

      expect(prismaMock.product.findUnique)
        .toHaveBeenCalledWith({
          where: {
            id: sampleProduct.id,
          },
        });

      expect(result).toEqual(sampleProduct);
    });

    it("handles missing products without database access", async () => {
      prismaMock.product.findUnique
        .mockResolvedValue(null);

      const result = await getProductById(
        "PRD-NONEXISTENT"
      );

      expect(result).toBeUndefined();

      expect(prismaMock.product.findUnique)
        .toHaveBeenCalledWith({
          where: {
            id: "PRD-NONEXISTENT",
          },
        });
    });

    it("propagates simulated database failures", async () => {
      const error = new Error(
        "Simulated database failure"
      );

      prismaMock.product.findUnique
        .mockRejectedValue(error);

      await expect(
        getProductById(sampleProduct.id)
      ).rejects.toBe(error);
    });
  });
});
