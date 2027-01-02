import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Prisma } from "../../../src/generated/prisma/client";

import {
  DatabaseError,
  DatabaseUnavailableError,
} from "../../../src/errors/database-error";

import {
  createApiProduct,
} from "../../helpers/product-fixtures";

import type {
  ProductQueryResult,
} from "../../../src/types/product-query";

const serviceMock = vi.hoisted(() => ({
  queryProducts: vi.fn(),
  createProduct: vi.fn(),
}));

vi.mock(
  "../../../src/services/product-service",
  () => serviceMock
);

vi.mock("next/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

import { connection } from "next/server";
import { GET } from "../../../src/app/api/products/route";

function createRequest(query = ""): Request {
  return new Request(
    `http://localhost:4001/api/products${query}`,
    { method: "GET" }
  );
}

function createResult(
  overrides: Partial<ProductQueryResult> = {}
): ProductQueryResult {
  return {
    count: 1,
    pagination: {
      page: 1,
      limit: 10,
      totalProducts: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
    data: [createApiProduct()],
    ...overrides,
  };
}

describe("GET /api/products", () => {
  beforeEach(() => {
    serviceMock.queryProducts.mockReset();
    serviceMock.createProduct.mockReset();

    serviceMock.queryProducts.mockResolvedValue(
      createResult()
    );

    vi.mocked(connection).mockResolvedValue(undefined);

    vi.spyOn(console, "warn")
      .mockImplementation(() => {});

    vi.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  describe("Successful responses", () => {
    it("returns HTTP 200 and the expected response body", async () => {
      const response = await GET(createRequest());

      expect(response.status).toBe(200);

      expect(await response.json()).toEqual({
        success: true,
        ...createResult(),
      });
    });

    it("passes default query parameters to the service", async () => {
      await GET(createRequest());

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledExactlyOnceWith({
          sortBy: "id",
          sortOrder: "asc",
          page: 1,
          limit: 10,
        });
    });

    it("returns a JSON content type", async () => {
      const response = await GET(createRequest());

      expect(response.headers.get("content-type"))
        .toContain("application/json");
    });

    it("calls the Next.js connection function", async () => {
      await GET(createRequest());

      expect(connection).toHaveBeenCalledTimes(1);
    });

    it("passes search parameters to the service", async () => {
      await GET(createRequest("?search=Monitor"));

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            search: "Monitor",
          })
        );
    });

    it("passes category filters to the service", async () => {
      await GET(
        createRequest("?category=Electronics")
      );

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            category: "Electronics",
          })
        );
    });

    it("converts price filters into numbers", async () => {
      await GET(
        createRequest("?minPrice=500&maxPrice=5000")
      );

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            minPrice: 500,
            maxPrice: 5000,
          })
        );
    });

    it.each([
      { value: "true", expected: true },
      { value: "false", expected: false },
    ])(
      "converts inStock=$value into a boolean",
      async ({ value, expected }) => {
        await GET(
          createRequest(`?inStock=${value}`)
        );

        expect(serviceMock.queryProducts)
          .toHaveBeenCalledWith(
            expect.objectContaining({
              inStock: expected,
            })
          );
      }
    );

    it("passes sorting options to the service", async () => {
      await GET(
        createRequest(
          "?sortBy=price&sortOrder=desc"
        )
      );

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: "price",
            sortOrder: "desc",
          })
        );
    });

    it("passes pagination options as numbers", async () => {
      await GET(
        createRequest("?page=2&limit=5")
      );

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            page: 2,
            limit: 5,
          })
        );
    });

    it("supports combined query parameters", async () => {
      const response = await GET(
        createRequest(
          "?search=Monitor&category=Electronics" +
          "&minPrice=100&maxPrice=20000" +
          "&inStock=true&sortBy=price" +
          "&sortOrder=desc&page=2&limit=5"
        )
      );

      expect(response.status).toBe(200);

      expect(serviceMock.queryProducts)
        .toHaveBeenCalledExactlyOnceWith({
          search: "Monitor",
          category: "Electronics",
          minPrice: 100,
          maxPrice: 20000,
          inStock: true,
          sortBy: "price",
          sortOrder: "desc",
          page: 2,
          limit: 5,
        });
    });

    it("returns an empty list successfully", async () => {
      serviceMock.queryProducts.mockResolvedValue(
        createResult({
          count: 0,
          data: [],
          pagination: {
            page: 1,
            limit: 10,
            totalProducts: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        })
      );

      const response = await GET(createRequest());
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.count).toBe(0);
      expect(body.data).toEqual([]);
      expect(body.pagination.totalPages).toBe(0);
    });

    it("returns an empty list for out-of-range pages", async () => {
      serviceMock.queryProducts.mockResolvedValue(
        createResult({
          count: 0,
          data: [],
          pagination: {
            page: 10,
            limit: 2,
            totalProducts: 5,
            totalPages: 3,
            hasNextPage: false,
            hasPreviousPage: true,
          },
        })
      );

      const response = await GET(
        createRequest("?page=10&limit=2")
      );

      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.data).toEqual([]);
      expect(body.pagination.totalProducts).toBe(5);
      expect(body.pagination.page).toBe(10);
    });
  });

  describe("Invalid query parameters", () => {
    it.each([
      "?page=0",
      "?page=-1",
      "?page=abc",
      "?limit=0",
      "?limit=101",
      "?minPrice=-100",
      "?maxPrice=10.123",
      "?minPrice=5000&maxPrice=100",
      "?sortBy=invalid",
      "?sortOrder=invalid",
      "?inStock=yes",
      "?search=",
      "?category=",
      "?unknown=value",
      "?page=1&page=2",
    ])(
      "rejects invalid query %s",
      async (query) => {
        const response = await GET(
          createRequest(query)
        );

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.success).toBe(false);

        expect(body.error.code)
          .toBe("INVALID_QUERY_PARAMETERS");

        expect(body.error.message)
          .toEqual(expect.any(String));

        expect(serviceMock.queryProducts)
          .not.toHaveBeenCalled();
      }
    );

    it("returns the expected page validation message", async () => {
      const response = await GET(
        createRequest("?page=0")
      );

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "INVALID_QUERY_PARAMETERS",
          message: "Page must be a positive integer",
        },
      });
    });

    it("sanitizes unsupported parameter messages", async () => {
      const response = await GET(
        createRequest("?unexpected=value")
      );

      const body = await response.json();

      expect(body.error.message).toBe(
        "Unsupported or duplicate query parameter"
      );
    });
  });

  describe("Error handling", () => {
    it("returns HTTP 503 when the database is unavailable", async () => {
      serviceMock.queryProducts.mockRejectedValue(
        new DatabaseUnavailableError()
      );

      const response = await GET(createRequest());

      expect(response.status).toBe(503);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "Database is temporarily unavailable",
        },
      });
    });

    it("maps Prisma P1001 into HTTP 503", async () => {
      serviceMock.queryProducts.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          "Simulated private database details",
          {
            code: "P1001",
            clientVersion: "7.10.1",
          }
        )
      );

      const response = await GET(createRequest());
      const body = await response.json();

      expect(response.status).toBe(503);
      expect(body.error.code)
        .toBe("DATABASE_UNAVAILABLE");

      expect(JSON.stringify(body))
        .not.toContain("private database details");
    });

    it("returns HTTP 500 for database operation failures", async () => {
      serviceMock.queryProducts.mockRejectedValue(
        new DatabaseError("Private database details")
      );

      const response = await GET(createRequest());

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Database operation failed",
        },
      });
    });

    it("sanitizes unexpected application errors", async () => {
      serviceMock.queryProducts.mockRejectedValue(
        new Error("Private application details")
      );

      const response = await GET(createRequest());

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
        },
      });
    });

    it("handles Next.js connection failures", async () => {
      vi.mocked(connection).mockRejectedValueOnce(
        new Error("Connection context failure")
      );

      const response = await GET(createRequest());

      expect(response.status).toBe(500);

      expect(serviceMock.queryProducts)
        .not.toHaveBeenCalled();
    });

    it("includes a valid request ID in error responses", async () => {
      const response = await GET(
        createRequest("?page=0")
      );

      expect(response.headers.get("x-request-id"))
        .toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
    });

    it("generates unique error request IDs", async () => {
      const first = await GET(
        createRequest("?page=0")
      );

      const second = await GET(
        createRequest("?page=0")
      );

      expect(first.headers.get("x-request-id"))
        .not.toBe(
          second.headers.get("x-request-id")
        );
    });

    it("prevents caching of error responses", async () => {
      const response = await GET(
        createRequest("?page=0")
      );

      expect(response.headers.get("cache-control"))
        .toBe("no-store");
    });

    it("logs structured API error information", async () => {
      const response = await GET(
        createRequest("?page=0")
      );

      expect(console.warn).toHaveBeenCalledTimes(1);

      const calls = vi.mocked(console.warn).mock.calls;
      const entry = JSON.parse(String(calls[0][0]));

      expect(entry).toMatchObject({
        service: "product-service",
        event: "api_request_failed",
        method: "GET",
        route: "/api/products",
        statusCode: 400,
        code: "INVALID_QUERY_PARAMETERS",
        requestId: response.headers.get("x-request-id"),
      });
    });
  });
});
