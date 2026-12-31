
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import { Prisma } from "../../../src/generated/prisma/client";

import { mapPrismaError } from "../../../src/lib/prisma-error-handler";

import { AppError } from "../../../src/errors/app-error";
import { ValidationError } from "../../../src/errors/validation-error";
import { NotFoundError } from "../../../src/errors/not-found-error";
import { ConflictError } from "../../../src/errors/conflict-error";

import {
  DatabaseError,
  DatabaseUnavailableError,
} from "../../../src/errors/database-error";

const CLIENT_VERSION = "7.10.1";

function createKnownError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(
    "Simulated Prisma request error",
    {
      code,
      clientVersion: CLIENT_VERSION,
    }
  );
}

function createInitializationError(code?: string) {
  return new Prisma.PrismaClientInitializationError(
    "Simulated database initialization error",
    CLIENT_VERSION,
    code
  );
}

describe("mapPrismaError", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  describe("Existing application errors", () => {
    it("should preserve an existing AppError", () => {
      const error = new AppError(
        "Bad request",
        400,
        "BAD_REQUEST"
      );

      expect(mapPrismaError(error)).toBe(error);
    });

    it("should preserve an existing ValidationError", () => {
      const error = new ValidationError();

      expect(mapPrismaError(error)).toBe(error);
    });

    it("should preserve an existing NotFoundError", () => {
      const error = new NotFoundError();

      expect(mapPrismaError(error)).toBe(error);
    });

    it("should preserve an existing ConflictError", () => {
      const error = new ConflictError();

      expect(mapPrismaError(error)).toBe(error);
    });

    it("should preserve an existing DatabaseError", () => {
      const error = new DatabaseError();

      expect(mapPrismaError(error)).toBe(error);
    });

    it("should preserve an existing DatabaseUnavailableError", () => {
      const error = new DatabaseUnavailableError();

      expect(mapPrismaError(error)).toBe(error);
    });
  });

  describe("Known database unavailability errors", () => {
    it.each([
      "P1001",
      "P1002",
      "P1017",
      "P2024",
    ])("should map %s to DatabaseUnavailableError", (code) => {
      const error = createKnownError(code);

      const result = mapPrismaError(error);

      expect(result).toBeInstanceOf(
        DatabaseUnavailableError
      );

      expect(result).toMatchObject({
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
        message: "Database is temporarily unavailable",
        isOperational: true,
      });
    });
  });

  describe("Known Prisma request errors", () => {
    it("should map P2000 to ValidationError", () => {
      const result = mapPrismaError(
        createKnownError("P2000")
      );

      expect(result).toBeInstanceOf(ValidationError);

      expect(result).toMatchObject({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message:
          "A provided value exceeds the allowed length",
      });
    });

    it("should map P2002 to ConflictError", () => {
      const result = mapPrismaError(
        createKnownError("P2002")
      );

      expect(result).toBeInstanceOf(ConflictError);

      expect(result).toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
        message:
          "A resource with the same unique value already exists",
      });
    });

    it("should map P2003 to ConflictError", () => {
      const result = mapPrismaError(
        createKnownError("P2003")
      );

      expect(result).toBeInstanceOf(ConflictError);

      expect(result).toMatchObject({
        statusCode: 409,
        code: "CONFLICT",
        message:
          "The operation conflicts with a related resource",
      });
    });

    it("should map P2025 to NotFoundError", () => {
      const result = mapPrismaError(
        createKnownError("P2025")
      );

      expect(result).toBeInstanceOf(NotFoundError);

      expect(result).toMatchObject({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Required resource not found",
      });
    });

    it.each([
      "P2001",
      "P2011",
      "P2021",
      "P2022",
      "P2034",
      "P9999",
    ])("should map unhandled code %s to DatabaseError", (code) => {
      const result = mapPrismaError(
        createKnownError(code)
      );

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).not.toBeInstanceOf(
        DatabaseUnavailableError
      );

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
        message: "Database operation failed",
      });
    });
  });

  describe("Prisma initialization errors", () => {
    it.each([
      "P1001",
      "P1002",
      "P1017",
      "P2024",
    ])("should map initialization error %s to DatabaseUnavailableError", (code) => {
      const result = mapPrismaError(
        createInitializationError(code)
      );

      expect(result).toBeInstanceOf(
        DatabaseUnavailableError
      );

      expect(result).toMatchObject({
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });
    });

    it("should map authentication failure to DatabaseError", () => {
      const result = mapPrismaError(
        createInitializationError("P1000")
      );

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
      });
    });

    it("should handle initialization errors without an error code", () => {
      const result = mapPrismaError(
        createInitializationError()
      );

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
      });
    });
  });

  describe("Other recognized Prisma exceptions", () => {
    it("should map unknown request errors to DatabaseError", () => {
      const error =
        new Prisma.PrismaClientUnknownRequestError(
          "Simulated unknown request error",
          {
            clientVersion: CLIENT_VERSION,
          }
        );

      const result = mapPrismaError(error);

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
      });
    });

    it("should map Prisma validation errors to DatabaseError", () => {
      const error =
        new Prisma.PrismaClientValidationError(
          "Simulated Prisma query validation failure",
          {
            clientVersion: CLIENT_VERSION,
          }
        );

      const result = mapPrismaError(error);

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
      });
    });

    it("should map Prisma Rust panic errors to DatabaseError", () => {
      const error =
        new Prisma.PrismaClientRustPanicError(
          "Simulated engine failure",
          CLIENT_VERSION
        );

      const result = mapPrismaError(error);

      expect(result).toBeInstanceOf(DatabaseError);

      expect(result).toMatchObject({
        statusCode: 500,
        code: "DATABASE_ERROR",
      });
    });
  });

  describe("Unrecognized errors", () => {
    it("should return undefined for a generic Error", () => {
      expect(
        mapPrismaError(new Error("Unexpected failure"))
      ).toBeUndefined();
    });

    it("should return undefined for a TypeError", () => {
      expect(
        mapPrismaError(new TypeError("Invalid operation"))
      ).toBeUndefined();
    });

    it("should return undefined for a SyntaxError", () => {
      expect(
        mapPrismaError(new SyntaxError("Invalid syntax"))
      ).toBeUndefined();
    });

    it.each([
      ["null", null],
      ["undefined", undefined],
      ["string", "Unexpected failure"],
      ["number", 500],
      ["boolean", false],
      ["empty object", {}],
      ["plain object with Prisma code", { code: "P2002" }],
    ])("should return undefined for %s", (_label, input) => {
      expect(mapPrismaError(input)).toBeUndefined();
    });
  });

  describe("Error message sanitization", () => {
    it("should not expose raw Prisma error messages", () => {
      const error =
        new Prisma.PrismaClientKnownRequestError(
          "Internal database implementation details",
          {
            code: "P2002",
            clientVersion: CLIENT_VERSION,
          }
        );

      const result = mapPrismaError(error);

      expect(result?.message).not.toContain(
        "Internal database implementation details"
      );

      expect(result?.message).toBe(
        "A resource with the same unique value already exists"
      );
    });

    it("should not expose raw initialization error messages", () => {
      const error =
        new Prisma.PrismaClientInitializationError(
          "Internal database connection details",
          CLIENT_VERSION,
          "P1001"
        );

      const result = mapPrismaError(error);

      expect(result?.message).toBe(
        "Database is temporarily unavailable"
      );

      expect(result?.message).not.toContain(
        "Internal database connection details"
      );
    });
  });
});
