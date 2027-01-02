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
  DELETE,
} from "../../../src/app/api/products/[id]/route";

function createContext(id = sampleProduct.id) {
  return {
    params: Promise.resolve({ id }),
  };
}

function createRequest(id = sampleProduct.id) {
  return new Request(
    `http://localhost:4001/api/products/${id}`,
    { method: "DELETE" }
  );
}

describe("DELETE /api/products/:id", () => {
  beforeEach(() => {
    serviceMock.getProductById.mockReset();
    serviceMock.updateProduct.mockReset();
    serviceMock.deleteProduct.mockReset();

    serviceMock.deleteProduct
      .mockResolvedValue(true);

    vi.spyOn(console, "warn")
      .mockImplementation(() => {});

    vi.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  it("returns HTTP 204 after successful deletion", async () => {
    const response = await DELETE(
      createRequest(),
      createContext()
    );

    expect(response.status).toBe(204);
  });

  it("returns an empty response body", async () => {
    const response = await DELETE(
      createRequest(),
      createContext()
    );

    expect(await response.text()).toBe("");
  });

  it("passes the correct product ID to the service", async () => {
    await DELETE(
      createRequest("PRD-TEST-002"),
      createContext("PRD-TEST-002")
    );

    expect(serviceMock.deleteProduct)
      .toHaveBeenCalledExactlyOnceWith(
        "PRD-TEST-002"
      );
  });

  it("does not perform an unnecessary existence lookup", async () => {
    await DELETE(
      createRequest(),
      createContext()
    );

    expect(serviceMock.getProductById)
      .not.toHaveBeenCalled();
  });

  it("returns HTTP 404 for missing products", async () => {
    serviceMock.deleteProduct
      .mockResolvedValue(false);

    const response = await DELETE(
      createRequest("PRD-MISSING"),
      createContext("PRD-MISSING")
    );

    expect(response.status).toBe(404);

    expect(await response.json()).toEqual({
      success: false,
      error: {
        code: "PRODUCT_NOT_FOUND",
        message: "Product not found",
      },
    });
  });

  it("handles repeated deletion attempts", async () => {
    serviceMock.deleteProduct
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const first = await DELETE(
      createRequest(),
      createContext()
    );

    const second = await DELETE(
      createRequest(),
      createContext()
    );

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("maps Prisma P2003 into HTTP 409", async () => {
    serviceMock.deleteProduct.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        "Private relationship details",
        {
          code: "P2003",
          clientVersion: "7.10.1",
        }
      )
    );

    const response = await DELETE(
      createRequest(),
      createContext()
    );

    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error.code).toBe("CONFLICT");

    expect(JSON.stringify(body))
      .not.toContain("Private relationship details");
  });

  it("returns HTTP 503 for database unavailability", async () => {
    serviceMock.deleteProduct.mockRejectedValue(
      new DatabaseUnavailableError()
    );

    const response = await DELETE(
      createRequest(),
      createContext()
    );

    expect(response.status).toBe(503);

    const body = await response.json();

    expect(body.error.code)
      .toBe("DATABASE_UNAVAILABLE");
  });

  it("sanitizes database operation failures", async () => {
    serviceMock.deleteProduct.mockRejectedValue(
      new DatabaseError("Private database details")
    );

    const response = await DELETE(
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

  it("sanitizes unexpected deletion failures", async () => {
    serviceMock.deleteProduct.mockRejectedValue(
      new Error("Private application details")
    );

    const response = await DELETE(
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
    const response = await DELETE(
      createRequest(),
      {
        params: Promise.reject(
          new Error("Route context failure")
        ),
      }
    );

    expect(response.status).toBe(500);

    expect(serviceMock.deleteProduct)
      .not.toHaveBeenCalled();
  });

  it("includes request ID and no-store error headers", async () => {
    serviceMock.deleteProduct
      .mockResolvedValue(false);

    const response = await DELETE(
      createRequest(),
      createContext()
    );

    expect(response.headers.get("x-request-id"))
      .toBeTruthy();

    expect(response.headers.get("cache-control"))
      .toBe("no-store");
  });

  it("logs errors using the DELETE method and correct route", async () => {
    serviceMock.deleteProduct
      .mockResolvedValue(false);

    const response = await DELETE(
      createRequest(),
      createContext()
    );

    const calls = vi.mocked(console.warn).mock.calls;
    const entry = JSON.parse(String(calls[0][0]));

    expect(entry).toMatchObject({
      method: "DELETE",
      route: "/api/products/:id",
      statusCode: 404,
      code: "PRODUCT_NOT_FOUND",
      requestId: response.headers.get("x-request-id"),
    });
  });
});
