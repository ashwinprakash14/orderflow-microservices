
import { describe, expect, it, vi } from "vitest";

import type {
  ProductQuery,
  ProductSortBy,
  SortOrder,
} from "../../../src/types/product-query";

vi.mock("../../../src/lib/prisma", () => ({
  prisma: {},
}));

import {
  buildProductWhere,
  buildProductOrderBy,
  buildProductPagination,
  buildPaginationMetadata,
} from "../../../src/services/product-service";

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

describe("Product query builders", () => {
  describe("buildProductWhere", () => {
    it("returns empty conditions without filters", () => {
      expect(buildProductWhere(createQuery()))
        .toEqual({});
    });

    it("builds case-insensitive search conditions", () => {
      const query = createQuery({
        search: "Wireless",
      });

      expect(buildProductWhere(query)).toEqual({
        OR: [
          {
            name: {
              contains: "Wireless",
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: "Wireless",
              mode: "insensitive",
            },
          },
        ],
      });
    });

    it("builds case-insensitive category conditions", () => {
      const query = createQuery({
        category: "Electronics",
      });

      expect(buildProductWhere(query)).toEqual({
        category: {
          equals: "Electronics",
          mode: "insensitive",
        },
      });
    });

    it("builds minimum price conditions", () => {
      const query = createQuery({
        minPrice: 500,
      });

      expect(buildProductWhere(query)).toEqual({
        price: {
          gte: 500,
        },
      });
    });

    it("builds maximum price conditions", () => {
      const query = createQuery({
        maxPrice: 5000,
      });

      expect(buildProductWhere(query)).toEqual({
        price: {
          lte: 5000,
        },
      });
    });

    it("combines minimum and maximum prices", () => {
      const query = createQuery({
        minPrice: 500,
        maxPrice: 5000,
      });

      expect(buildProductWhere(query)).toEqual({
        price: {
          gte: 500,
          lte: 5000,
        },
      });
    });

    it("preserves zero price boundaries", () => {
      const query = createQuery({
        minPrice: 0,
        maxPrice: 0,
      });

      expect(buildProductWhere(query)).toEqual({
        price: {
          gte: 0,
          lte: 0,
        },
      });
    });

    it("filters products that are in stock", () => {
      const query = createQuery({
        inStock: true,
      });

      expect(buildProductWhere(query)).toEqual({
        stock: {
          gt: 0,
        },
      });
    });

    it("filters products that are out of stock", () => {
      const query = createQuery({
        inStock: false,
      });

      expect(buildProductWhere(query)).toEqual({
        stock: {
          equals: 0,
        },
      });
    });

    it("combines all supported filter conditions", () => {
      const query = createQuery({
        search: "Mouse",
        category: "Electronics",
        minPrice: 100,
        maxPrice: 2000,
        inStock: true,
      });

      expect(buildProductWhere(query)).toEqual({
        OR: [
          {
            name: {
              contains: "Mouse",
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: "Mouse",
              mode: "insensitive",
            },
          },
        ],
        category: {
          equals: "Electronics",
          mode: "insensitive",
        },
        price: {
          gte: 100,
          lte: 2000,
        },
        stock: {
          gt: 0,
        },
      });
    });
  });

  describe("buildProductOrderBy", () => {
    const sortFields: ProductSortBy[] = [
      "id",
      "name",
      "category",
      "price",
      "stock",
      "createdAt",
    ];

    const sortOrders: SortOrder[] = [
      "asc",
      "desc",
    ];

    const sortCases = sortFields.flatMap(
      (sortBy) =>
        sortOrders.map((sortOrder) => ({
          sortBy,
          sortOrder,
        }))
    );

    it.each(sortCases)(
      "sorts by $sortBy in $sortOrder order",
      ({ sortBy, sortOrder }) => {
        const query = createQuery({
          sortBy,
          sortOrder,
        });

        const expected =
          sortBy === "id"
            ? [{ id: sortOrder }]
            : [
                { [sortBy]: sortOrder },
                { id: "asc" },
              ];

        expect(buildProductOrderBy(query))
          .toEqual(expected);
      }
    );
  });

  describe("buildProductPagination", () => {
    it.each([
      {
        page: 1,
        limit: 10,
        skip: 0,
        take: 10,
      },
      {
        page: 2,
        limit: 10,
        skip: 10,
        take: 10,
      },
      {
        page: 3,
        limit: 5,
        skip: 10,
        take: 5,
      },
      {
        page: 5,
        limit: 20,
        skip: 80,
        take: 20,
      },
      {
        page: 2,
        limit: 100,
        skip: 100,
        take: 100,
      },
      {
        page: 2147483648,
        limit: 1,
        skip: 2147483647,
        take: 1,
      },
    ])(
      "calculates pagination for page $page and limit $limit",
      ({ page, limit, skip, take }) => {
        const query = createQuery({
          page,
          limit,
        });

        expect(buildProductPagination(query))
          .toEqual({
            skip,
            take,
          });
      }
    );
  });

  describe("buildPaginationMetadata", () => {
    it.each([
      {
        page: 1,
        limit: 10,
        totalProducts: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      {
        page: 1,
        limit: 10,
        totalProducts: 5,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      {
        page: 1,
        limit: 10,
        totalProducts: 20,
        totalPages: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      },
      {
        page: 2,
        limit: 10,
        totalProducts: 20,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      },
      {
        page: 2,
        limit: 10,
        totalProducts: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
      {
        page: 3,
        limit: 10,
        totalProducts: 25,
        totalPages: 3,
        hasNextPage: false,
        hasPreviousPage: true,
      },
      {
        page: 5,
        limit: 10,
        totalProducts: 25,
        totalPages: 3,
        hasNextPage: false,
        hasPreviousPage: true,
      },
      {
        page: 2,
        limit: 10,
        totalProducts: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: true,
      },
    ])(
      "builds metadata for page $page with $totalProducts products",
      ({
        page,
        limit,
        totalProducts,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      }) => {
        const query = createQuery({
          page,
          limit,
        });

        expect(
          buildPaginationMetadata(
            query,
            totalProducts
          )
        ).toEqual({
          page,
          limit,
          totalProducts,
          totalPages,
          hasNextPage,
          hasPreviousPage,
        });
      }
    );
  });
});
