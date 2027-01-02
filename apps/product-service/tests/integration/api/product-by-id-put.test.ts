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
  sampleProduct,
  sampleProductInput,
  createApiProduct,
} from "../../helpers/product-fixtures";

const serviceMock = vi.hoisted(() => ({
  getProductById: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock(
  "../../../src/services/product-service",
  () => serviceMock
);

import {
  PUT,
} from "../../../src/app/api/products/[id]/route";

const updatedInput = {
  ...sampleProductInput,
  price: 12999,
  stock: 25,
};

const updatedProduct = createApiProduct({
  price: 12999,
  stock: 25,
});

function createContext(id = sampleProduct.id) {
  return {
    params: Promise.resolve({ id }),
  };
}

function createRequest(body: unknown = updatedInput) {
  return new Request(
    `http://localhost:4001/api/products/${sampleProduct.id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
}

function createRawRequest(body: string) {
  return new Request(
    `http://localhost:4001/api/products/${sampleProduct.id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body,
    }
  );
}

describe("PUT /api/products/:id", () => {
  beforeEach(() => {
    serviceMock.getProductById.mockReset();
    serviceMock.updateProduct.mockReset();
    serviceMock.deleteProduct.mockReset();

    serviceMock.getProductById.mockResolvedValue(
      createApiProduct()
    );

    serviceMock.updateProduct.mockResolvedValue(
      updatedProduct
    );

    vi.spyOn(console, "warn")
      .mockImplementation(() => {});

    vi.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  describe("Successful updates", () => {
    it("returns HTTP 200 and the updated product", async () => {
      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(200);

      expect(await response.json()).toEqual({
        success: true,
        message: "Product updated successfully",
        data: updatedProduct,
      });
    });

    it("checks whether the product exists", async () => {
      await PUT(createRequest(), createContext());

      expect(serviceMock.getProductById)
        .toHaveBeenCalledExactlyOnceWith(
          sampleProduct.id
        );
    });

    it("passes validated data and ID to the update service", async () => {
      await PUT(createRequest(), createContext());

      expect(serviceMock.updateProduct)
        .toHaveBeenCalledExactlyOnceWith(
          sampleProduct.id,
          updatedInput
        );
    });

    it("checks existence before performing the update", async () => {
      await PUT(createRequest(), createContext());

      expect(
        serviceMock.getProductById.mock
          .invocationCallOrder[0]
      ).toBeLessThan(
        serviceMock.updateProduct.mock
          .invocationCallOrder[0]
      );
    });

    it("normalizes whitespace in product fields", async () => {
      const response = await PUT(
        createRequest({
          ...updatedInput,
          name: "  Gaming Monitor  ",
          category: "  Electronics  ",
          description: "  High-resolution gaming monitor  ",
        }),
        createContext()
      );

      expect(response.status).toBe(200);

      expect(serviceMock.updateProduct)
        .toHaveBeenCalledWith(
          sampleProduct.id,
          updatedInput
        );
    });

    it("removes unknown fields from update input", async () => {
      const response = await PUT(
        createRequest({
          ...updatedInput,
          id: "DIFFERENT-ID",
          extra: true,
        }),
        createContext()
      );

      expect(response.status).toBe(200);

      expect(serviceMock.updateProduct)
        .toHaveBeenCalledExactlyOnceWith(
          sampleProduct.id,
          updatedInput
        );
    });

    it("accepts zero price and zero stock", async () => {
      const input = {
        ...updatedInput,
        price: 0,
        stock: 0,
      };

      serviceMock.updateProduct.mockResolvedValue(
        createApiProduct({
          price: 0,
          stock: 0,
        })
      );

      const response = await PUT(
        createRequest(input),
        createContext()
      );

      expect(response.status).toBe(200);

      expect(serviceMock.updateProduct)
        .toHaveBeenCalledWith(
          sampleProduct.id,
          input
        );
    });
  });

  describe("Missing products", () => {
    it("returns HTTP 404 when the product does not exist", async () => {
      serviceMock.getProductById
        .mockResolvedValue(undefined);

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(404);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "PRODUCT_NOT_FOUND",
          message: "Product not found",
        },
      });

      expect(serviceMock.updateProduct)
        .not.toHaveBeenCalled();
    });

    it("returns HTTP 404 when the product disappears before update", async () => {
      serviceMock.updateProduct
        .mockResolvedValue(undefined);

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(404);

      const body = await response.json();

      expect(body.error.code)
        .toBe("PRODUCT_NOT_FOUND");

      expect(serviceMock.getProductById)
        .toHaveBeenCalledTimes(1);

      expect(serviceMock.updateProduct)
        .toHaveBeenCalledTimes(1);
    });
  });

  describe("Request validation", () => {
    it.each([
      "",
      "{",
      '{"price":}',
    ])(
      "rejects malformed JSON: %s",
      async (rawBody) => {
        const response = await PUT(
          createRawRequest(rawBody),
          createContext()
        );

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.error.code).toBe("INVALID_JSON");

        expect(serviceMock.updateProduct)
          .not.toHaveBeenCalled();
      }
    );

    it.each([
      "name",
      "description",
      "category",
      "price",
      "currency",
      "stock",
    ] as const)(
      "rejects missing required field %s",
      async (field) => {
        const input: Partial<
          typeof sampleProductInput
        > = {
          ...updatedInput,
        };

        delete input[field];

        const response = await PUT(
          createRequest(input),
          createContext()
        );

        const body = await response.json();

        expect(response.status).toBe(400);

        expect(body.error.code)
          .toBe("VALIDATION_ERROR");

        expect(body.error.details).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ field }),
          ])
        );

        expect(serviceMock.updateProduct)
          .not.toHaveBeenCalled();
      }
    );

    it("rejects partial updates", async () => {
      const response = await PUT(
        createRequest({ stock: 50 }),
        createContext()
      );

      expect(response.status).toBe(400);

      expect(serviceMock.updateProduct)
        .not.toHaveBeenCalled();
    });

    it.each([
      { field: "price", value: -1 },
      { field: "price", value: 99.123 },
      { field: "stock", value: -1 },
      { field: "stock", value: 1.5 },
      { field: "currency", value: "inr" },
      { field: "name", value: "" },
    ])(
      "rejects invalid $field values",
      async ({ field, value }) => {
        const response = await PUT(
          createRequest({
            ...updatedInput,
            [field]: value,
          }),
          createContext()
        );

        const body = await response.json();

        expect(response.status).toBe(400);

        expect(body.error.code)
          .toBe("VALIDATION_ERROR");

        expect(body.error.details).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ field }),
          ])
        );

        expect(serviceMock.updateProduct)
          .not.toHaveBeenCalled();
      }
    );
  });

  describe("Error handling", () => {
    it("handles database failures during existence checks", async () => {
      serviceMock.getProductById.mockRejectedValue(
        new DatabaseUnavailableError()
      );

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(503);

      expect(serviceMock.updateProduct)
        .not.toHaveBeenCalled();
    });

    it("returns HTTP 503 when update database access fails", async () => {
      serviceMock.updateProduct.mockRejectedValue(
        new DatabaseUnavailableError()
      );

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(503);

      const body = await response.json();

      expect(body.error.code)
        .toBe("DATABASE_UNAVAILABLE");
    });

    it("maps Prisma P2002 into HTTP 409", async () => {
      serviceMock.updateProduct.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          "Private database details",
          {
            code: "P2002",
            clientVersion: "7.10.1",
          }
        )
      );

      const response = await PUT(
        createRequest(),
        createContext()
      );

      const body = await response.json();

      expect(response.status).toBe(409);
      expect(body.error.code).toBe("CONFLICT");

      expect(JSON.stringify(body))
        .not.toContain("Private database details");
    });

    it("sanitizes database operation errors", async () => {
      serviceMock.updateProduct.mockRejectedValue(
        new DatabaseError("Private database details")
      );

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "DATABASE_ERROR",
          message: "Database operation failed",
        },
      });
    });

    it("sanitizes unexpected update failures", async () => {
      serviceMock.updateProduct.mockRejectedValue(
        new Error("Private application details")
      );

      const response = await PUT(
        createRequest(),
        createContext()
      );

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
        },
      });
    });

    it("handles rejected route parameters", async () => {
      const response = await PUT(
        createRequest(),
        {
          params: Promise.reject(
            new Error("Route context failure")
          ),
        }
      );

      expect(response.status).toBe(500);

      expect(serviceMock.getProductById)
        .not.toHaveBeenCalled();

      expect(serviceMock.updateProduct)
        .not.toHaveBeenCalled();
    });

    it("returns request ID and no-store headers", async () => {
      const response = await PUT(
        createRequest({}),
        createContext()
      );

      expect(response.status).toBe(400);

      expect(response.headers.get("x-request-id"))
        .toBeTruthy();

      expect(response.headers.get("cache-control"))
        .toBe("no-store");
    });

    it("logs errors using the PUT method and correct route", async () => {
      const response = await PUT(
        createRequest({}),
        createContext()
      );

      const calls = vi.mocked(console.warn).mock.calls;
      const entry = JSON.parse(String(calls[0][0]));

      expect(entry).toMatchObject({
        method: "PUT",
        route: "/api/products/:id",
        statusCode: 400,
        code: "VALIDATION_ERROR",
        requestId: response.headers.get("x-request-id"),
      });
    });
  });
});
