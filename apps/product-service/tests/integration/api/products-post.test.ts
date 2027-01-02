import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Prisma } from "../../../src/generated/prisma/client";

import {
  ConflictError,
} from "../../../src/errors/conflict-error";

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
  queryProducts: vi.fn(),
  createProduct: vi.fn(),
}));

vi.mock(
  "../../../src/services/product-service",
  () => serviceMock
);

import { POST } from "../../../src/app/api/products/route";

function createRequest(body: unknown): Request {
  return new Request(
    "http://localhost:4001/api/products",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
}

function createRawRequest(body: string): Request {
  return new Request(
    "http://localhost:4001/api/products",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body,
    }
  );
}

function createPrismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(
    "Private database information",
    {
      code,
      clientVersion: "7.10.1",
    }
  );
}

describe("POST /api/products", () => {
  beforeEach(() => {
    serviceMock.createProduct.mockReset();
    serviceMock.queryProducts.mockReset();

    serviceMock.createProduct.mockResolvedValue(
      createApiProduct()
    );

    vi.spyOn(console, "warn")
      .mockImplementation(() => {});

    vi.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  describe("Successful product creation", () => {
    it("returns HTTP 201 with the created product", async () => {
      const response = await POST(
        createRequest(sampleProductInput)
      );

      expect(response.status).toBe(201);

      expect(await response.json()).toEqual({
        success: true,
        message: "Product created successfully",
        data: sampleProduct,
      });
    });

    it("passes validated input to the service", async () => {
      await POST(
        createRequest(sampleProductInput)
      );

      expect(serviceMock.createProduct)
        .toHaveBeenCalledExactlyOnceWith(
          sampleProductInput
        );
    });

    it("returns JSON content", async () => {
      const response = await POST(
        createRequest(sampleProductInput)
      );

      expect(response.headers.get("content-type"))
        .toContain("application/json");
    });

    it("trims product text fields", async () => {
      const response = await POST(
        createRequest({
          ...sampleProductInput,
          name: "  Gaming Monitor  ",
          description: "  High-resolution gaming monitor  ",
          category: "  Electronics  ",
        })
      );

      expect(response.status).toBe(201);

      expect(serviceMock.createProduct)
        .toHaveBeenCalledWith(sampleProductInput);
    });

    it("removes unknown fields before creation", async () => {
      const response = await POST(
        createRequest({
          ...sampleProductInput,
          id: "CLIENT-SUPPLIED-ID",
          admin: true,
          extraField: "not allowed",
        })
      );

      expect(response.status).toBe(201);

      expect(serviceMock.createProduct)
        .toHaveBeenCalledExactlyOnceWith(
          sampleProductInput
        );
    });

    it("accepts zero price and zero stock", async () => {
      const input = {
        ...sampleProductInput,
        price: 0,
        stock: 0,
      };

      serviceMock.createProduct.mockResolvedValue(
        createApiProduct({
          price: 0,
          stock: 0,
        })
      );

      const response = await POST(
        createRequest(input)
      );

      expect(response.status).toBe(201);

      expect(serviceMock.createProduct)
        .toHaveBeenCalledWith(input);

      const body = await response.json();

      expect(body.data.price).toBe(0);
      expect(body.data.stock).toBe(0);
    });

    it("accepts valid decimal prices", async () => {
      const input = {
        ...sampleProductInput,
        price: 999.99,
      };

      serviceMock.createProduct.mockResolvedValue(
        createApiProduct({
          price: 999.99,
        })
      );

      const response = await POST(
        createRequest(input)
      );

      expect(response.status).toBe(201);

      expect(serviceMock.createProduct)
        .toHaveBeenCalledWith(input);

      const body = await response.json();

      expect(body.data.price).toBe(999.99);
    });

    it("returns the service-generated product ID", async () => {
      const product = createApiProduct({
        id: "PRD-SERVICE-GENERATED",
      });

      serviceMock.createProduct
        .mockResolvedValue(product);

      const response = await POST(
        createRequest(sampleProductInput)
      );

      const body = await response.json();

      expect(body.data.id)
        .toBe("PRD-SERVICE-GENERATED");
    });
  });

  describe("Malformed JSON requests", () => {
    it.each([
      "",
      "{",
      '{"name":}',
      '{"name":"Monitor",}',
      "not-json",
    ])(
      "rejects malformed JSON: %s",
      async (rawBody) => {
        const response = await POST(
          createRawRequest(rawBody)
        );

        expect(response.status).toBe(400);

        expect(await response.json()).toEqual({
          success: false,
          error: {
            code: "INVALID_JSON",
            message: "Request body contains invalid JSON",
          },
        });

        expect(serviceMock.createProduct)
          .not.toHaveBeenCalled();
      }
    );

    it("rejects a request without a body", async () => {
      const request = new Request(
        "http://localhost:4001/api/products",
        { method: "POST" }
      );

      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe("INVALID_JSON");

      expect(serviceMock.createProduct)
        .not.toHaveBeenCalled();
    });
  });

  describe("Required field validation", () => {
    it.each([
      "name",
      "description",
      "category",
      "price",
      "currency",
      "stock",
    ] as const)(
      "rejects a missing %s field",
      async (field) => {
        const input: Partial<
          typeof sampleProductInput
        > = {
          ...sampleProductInput,
        };

        delete input[field];

        const response = await POST(
          createRequest(input)
        );

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.success).toBe(false);
        expect(body.error.code)
          .toBe("VALIDATION_ERROR");

        expect(body.error.details).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              field,
              message: expect.any(String),
            }),
          ])
        );

        expect(serviceMock.createProduct)
          .not.toHaveBeenCalled();
      }
    );

    it("reports all missing fields for an empty object", async () => {
      const response = await POST(
        createRequest({})
      );

      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.details).toHaveLength(6);

      expect(serviceMock.createProduct)
        .not.toHaveBeenCalled();
    });

    it("rejects a null request body", async () => {
      const response = await POST(
        createRequest(null)
      );

      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code)
        .toBe("VALIDATION_ERROR");

      expect(serviceMock.createProduct)
        .not.toHaveBeenCalled();
    });

    it("rejects an array request body", async () => {
      const response = await POST(
        createRequest([sampleProductInput])
      );

      expect(response.status).toBe(400);

      expect(serviceMock.createProduct)
        .not.toHaveBeenCalled();
    });
  });

  describe("Invalid field values", () => {
    it.each([
      { field: "name", value: "" },
      { field: "name", value: "   " },
      { field: "name", value: "a".repeat(151) },
      { field: "description", value: "" },
      { field: "category", value: "" },
      { field: "category", value: "a".repeat(101) },
      { field: "price", value: -100 },
      { field: "price", value: "999" },
      { field: "price", value: 100.123 },
      { field: "price", value: 10000000000 },
      { field: "currency", value: "inr" },
      { field: "currency", value: "IN" },
      { field: "stock", value: -1 },
      { field: "stock", value: 1.5 },
      { field: "stock", value: 2147483648 },
      { field: "stock", value: "10" },
    ])(
      "rejects invalid $field: $value",
      async ({ field, value }) => {
        const response = await POST(
          createRequest({
            ...sampleProductInput,
            [field]: value,
          })
        );

        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body.success).toBe(false);
        expect(body.error.code)
          .toBe("VALIDATION_ERROR");

        expect(body.error.details).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              field,
              message: expect.any(String),
            }),
          ])
        );

        expect(serviceMock.createProduct)
          .not.toHaveBeenCalled();
      }
    );

    it("reports multiple invalid fields together", async () => {
      const response = await POST(
        createRequest({
          ...sampleProductInput,
          name: "",
          price: -100,
          stock: -5,
        })
      );

      const body = await response.json();

      expect(response.status).toBe(400);

      expect(
        body.error.details.map(
          (detail: { field: string }) => detail.field
        )
      ).toEqual(
        expect.arrayContaining([
          "name",
          "price",
          "stock",
        ])
      );

      expect(serviceMock.createProduct)
        .not.toHaveBeenCalled();
    });
  });

  describe("Service error handling", () => {
    it("returns HTTP 409 for application conflicts", async () => {
      serviceMock.createProduct.mockRejectedValue(
        new ConflictError("Product already exists")
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

      expect(response.status).toBe(409);

      expect(await response.json()).toEqual({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Product already exists",
        },
      });
    });

    it("maps Prisma P2002 into HTTP 409", async () => {
      serviceMock.createProduct.mockRejectedValue(
        createPrismaError("P2002")
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

      const body = await response.json();

      expect(response.status).toBe(409);
      expect(body.error.code).toBe("CONFLICT");

      expect(JSON.stringify(body))
        .not.toContain("Private database information");
    });

    it("maps Prisma P2000 into HTTP 400", async () => {
      serviceMock.createProduct.mockRejectedValue(
        createPrismaError("P2000")
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code)
        .toBe("VALIDATION_ERROR");
    });

    it("returns HTTP 503 for database unavailability", async () => {
      serviceMock.createProduct.mockRejectedValue(
        new DatabaseUnavailableError()
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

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
      serviceMock.createProduct.mockRejectedValue(
        createPrismaError("P1001")
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

      const body = await response.json();

      expect(response.status).toBe(503);
      expect(body.error.code)
        .toBe("DATABASE_UNAVAILABLE");
    });

    it("sanitizes database operation failures", async () => {
      serviceMock.createProduct.mockRejectedValue(
        new DatabaseError("Private database information")
      );

      const response = await POST(
        createRequest(sampleProductInput)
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

    it("sanitizes unexpected application errors", async () => {
      serviceMock.createProduct.mockRejectedValue(
        new Error("Private application information")
      );

      const response = await POST(
        createRequest(sampleProductInput)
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
  });

  describe("Error headers and structured logging", () => {
    it("includes a valid request ID", async () => {
      const response = await POST(
        createRequest({})
      );

      expect(response.headers.get("x-request-id"))
        .toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
    });

    it("prevents caching of error responses", async () => {
      const response = await POST(
        createRequest({})
      );

      expect(response.headers.get("cache-control"))
        .toBe("no-store");
    });

    it("logs validation errors as warnings", async () => {
      const response = await POST(
        createRequest({})
      );

      expect(console.warn).toHaveBeenCalledTimes(1);

      const calls = vi.mocked(console.warn).mock.calls;
      const entry = JSON.parse(String(calls[0][0]));

      expect(entry).toMatchObject({
        service: "product-service",
        event: "api_request_failed",
        level: "warn",
        method: "POST",
        route: "/api/products",
        statusCode: 400,
        code: "VALIDATION_ERROR",
        requestId: response.headers.get("x-request-id"),
      });
    });

    it("logs server failures as errors", async () => {
      serviceMock.createProduct.mockRejectedValue(
        new Error("Simulated failure")
      );

      const response = await POST(
        createRequest(sampleProductInput)
      );

      expect(console.error).toHaveBeenCalledTimes(1);

      const calls = vi.mocked(console.error).mock.calls;
      const entry = JSON.parse(String(calls[0][0]));

      expect(entry).toMatchObject({
        service: "product-service",
        event: "api_request_failed",
        level: "error",
        method: "POST",
        route: "/api/products",
        statusCode: 500,
        code: "INTERNAL_SERVER_ERROR",
        requestId: response.headers.get("x-request-id"),
      });
    });
  });
});
