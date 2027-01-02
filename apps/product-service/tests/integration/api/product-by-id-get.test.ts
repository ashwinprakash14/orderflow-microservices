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

vi.mock("next/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: vi.fn().mockResolvedValue(undefined),
  };
});

import { connection } from "next/server";

import {
  GET,
} from "../../../src/app/api/products/[id]/route";

function createContext(id = sampleProduct.id) {
  return {
    params: Promise.resolve({ id }),
  };
}

function createRequest(id = sampleProduct.id) {
  return new Request(
    `http://localhost:4001/api/products/${id}`,
    { method: "GET" }
  );
}

describe("GET /api/products/:id", () => {
  beforeEach(() => {
    serviceMock.getProductById.mockReset();
    serviceMock.updateProduct.mockReset();
    serviceMock.deleteProduct.mockReset();

    serviceMock.getProductById.mockResolvedValue(
      createApiProduct()
    );

    vi.mocked(connection)
      .mockResolvedValue(undefined);

    vi.spyOn(console, "warn")
      .mockImplementation(() => {});

    vi.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  it("returns HTTP 200 and the requested product", async () => {
    const response = await GET(
      createRequest(),
      createContext()
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      success: true,
      data: sampleProduct,
    });
  });

  it("passes the resolved product ID to the service", async () => {
    await GET(
      createRequest("PRD-TEST-002"),
      createContext("PRD-TEST-002")
    );

    expect(serviceMock.getProductById)
      .toHaveBeenCalledExactlyOnceWith(
        "PRD-TEST-002"
      );
  });

  it("calls the Next.js connection function", async () => {
    await GET(createRequest(), createContext());

    expect(connection).toHaveBeenCalledTimes(1);
  });

  it("returns JSON content", async () => {
    const response = await GET(
      createRequest(),
      createContext()
    );

    expect(response.headers.get("content-type"))
      .toContain("application/json");
  });

  it("returns HTTP 404 for a missing product", async () => {
    serviceMock.getProductById
      .mockResolvedValue(undefined);

    const response = await GET(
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

  it("returns HTTP 503 for database unavailability", async () => {
    serviceMock.getProductById.mockRejectedValue(
      new DatabaseUnavailableError()
    );

    const response = await GET(
      createRequest(),
      createContext()
    );

    expect(response.status).toBe(503);

    const body = await response.json();

    expect(body.error.code)
      .toBe("DATABASE_UNAVAILABLE");
  });

  it("maps Prisma P1001 into HTTP 503", async () => {
    serviceMock.getProductById.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        "Private database details",
        {
          code: "P1001",
          clientVersion: "7.10.1",
        }
      )
    );

    const response = await GET(
      createRequest(),
      createContext()
    );

    const body = await response.json();

    expect(response.status).toBe(503);

    expect(body.error.code)
      .toBe("DATABASE_UNAVAILABLE");

    expect(JSON.stringify(body))
      .not.toContain("Private database details");
  });

  it("returns sanitized database failures", async () => {
    serviceMock.getProductById.mockRejectedValue(
      new DatabaseError("Private database details")
    );

    const response = await GET(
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

  it("sanitizes unexpected application failures", async () => {
    serviceMock.getProductById.mockRejectedValue(
      new Error("Private application details")
    );

    const response = await GET(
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
    const response = await GET(
      createRequest(),
      {
        params: Promise.reject(
          new Error("Invalid route context")
        ),
      }
    );

    expect(response.status).toBe(500);

    expect(serviceMock.getProductById)
      .not.toHaveBeenCalled();
  });

  it("handles Next.js connection failures", async () => {
    vi.mocked(connection).mockRejectedValueOnce(
      new Error("Connection context failure")
    );

    const response = await GET(
      createRequest(),
      createContext()
    );

    expect(response.status).toBe(500);

    expect(serviceMock.getProductById)
      .not.toHaveBeenCalled();
  });

  it("includes a request ID and no-store header", async () => {
    serviceMock.getProductById
      .mockResolvedValue(undefined);

    const response = await GET(
      createRequest(),
      createContext()
    );

    expect(response.headers.get("x-request-id"))
      .toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );

    expect(response.headers.get("cache-control"))
      .toBe("no-store");
  });

  it("logs missing products using the correct route", async () => {
    serviceMock.getProductById
      .mockResolvedValue(undefined);

    const response = await GET(
      createRequest(),
      createContext()
    );

    const calls = vi.mocked(console.warn).mock.calls;
    const entry = JSON.parse(String(calls[0][0]));

    expect(entry).toMatchObject({
      method: "GET",
      route: "/api/products/:id",
      statusCode: 404,
      code: "PRODUCT_NOT_FOUND",
      requestId: response.headers.get("x-request-id"),
    });
  });
});
