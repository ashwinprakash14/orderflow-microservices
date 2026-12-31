
import { describe, it, expect } from "vitest";

import { AppError } from "../../../src/errors/app-error";
import { ValidationError } from "../../../src/errors/validation-error";
import { NotFoundError } from "../../../src/errors/not-found-error";
import { ConflictError } from "../../../src/errors/conflict-error";

import {
  DatabaseError,
  DatabaseUnavailableError,
} from "../../../src/errors/database-error";

describe("Custom application errors", () => {
  describe("ValidationError", () => {
    it("should have the correct default properties", () => {
      const error = new ValidationError();

      expect(error).toMatchObject({
        name: "ValidationError",
        message: "Validation failed",
        statusCode: 400,
        code: "VALIDATION_ERROR",
        isOperational: true,
      });
    });

    it("should inherit from AppError and Error", () => {
      const error = new ValidationError();

      expect(error).toBeInstanceOf(ValidationError);
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    });

    it("should accept a custom validation message", () => {
      const error = new ValidationError(
        "Request validation failed"
      );

      expect(error.message).toBe(
        "Request validation failed"
      );
    });

    it("should preserve field-level validation details", () => {
      const details = [
        {
          field: "name",
          message: "Name is required",
        },
        {
          field: "stock",
          message: "Stock must be non-negative",
        },
      ];

      const error = new ValidationError(
        "Request validation failed",
        details
      );

      expect(error.details).toEqual(details);
    });

    it.each([
      "VALIDATION_ERROR",
      "INVALID_QUERY_PARAMETERS",
      "INVALID_JSON",
      "BAD_REQUEST",
    ] as const)("should support error code %s", (code) => {
      const error = new ValidationError(
        "Invalid request",
        undefined,
        code
      );

      expect(error.code).toBe(code);
      expect(error.statusCode).toBe(400);
    });

    it("should leave details undefined when omitted", () => {
      const error = new ValidationError();

      expect(error.details).toBeUndefined();
    });
  });

  describe("NotFoundError", () => {
    it("should have the correct default properties", () => {
      const error = new NotFoundError();

      expect(error).toMatchObject({
        name: "NotFoundError",
        message: "Resource not found",
        statusCode: 404,
        code: "NOT_FOUND",
        isOperational: true,
      });
    });

    it("should inherit from AppError and Error", () => {
      const error = new NotFoundError();

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    });

    it("should support a product-specific error code", () => {
      const error = new NotFoundError(
        "Product not found",
        "PRODUCT_NOT_FOUND"
      );

      expect(error).toMatchObject({
        message: "Product not found",
        statusCode: 404,
        code: "PRODUCT_NOT_FOUND",
      });
    });

    it("should support a custom message", () => {
      const error = new NotFoundError(
        "Requested resource does not exist"
      );

      expect(error.message).toBe(
        "Requested resource does not exist"
      );
    });

    it("should leave details undefined", () => {
      expect(
        new NotFoundError().details
      ).toBeUndefined();
    });
  });

  describe("ConflictError", () => {
    it("should have the correct default properties", () => {
      const error = new ConflictError();

      expect(error).toMatchObject({
        name: "ConflictError",
        message: "Resource conflict",
        statusCode: 409,
        code: "CONFLICT",
        isOperational: true,
      });
    });

    it("should inherit from AppError and Error", () => {
      const error = new ConflictError();

      expect(error).toBeInstanceOf(ConflictError);
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    });

    it("should support a custom conflict message", () => {
      const error = new ConflictError(
        "Product already exists"
      );

      expect(error.message).toBe(
        "Product already exists"
      );
    });

    it("should preserve conflict details", () => {
      const details = [
        {
          field: "id",
          message: "Product ID already exists",
        },
      ];

      const error = new ConflictError(
        "Duplicate product",
        details
      );

      expect(error.details).toEqual(details);
    });

    it("should leave details undefined when omitted", () => {
      expect(
        new ConflictError().details
      ).toBeUndefined();
    });
  });

  describe("DatabaseError", () => {
    it("should have the correct default properties", () => {
      const error = new DatabaseError();

      expect(error).toMatchObject({
        name: "DatabaseError",
        message: "Database operation failed",
        statusCode: 500,
        code: "DATABASE_ERROR",
        isOperational: true,
      });
    });

    it("should inherit from AppError and Error", () => {
      const error = new DatabaseError();

      expect(error).toBeInstanceOf(DatabaseError);
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    });

    it("should support a custom database message", () => {
      const error = new DatabaseError(
        "Unable to retrieve products"
      );

      expect(error.message).toBe(
        "Unable to retrieve products"
      );
    });

    it("should support database unavailability properties", () => {
      const error = new DatabaseError(
        "Database unavailable",
        503,
        "DATABASE_UNAVAILABLE"
      );

      expect(error).toMatchObject({
        message: "Database unavailable",
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
      });
    });

    it("should leave details undefined", () => {
      expect(
        new DatabaseError().details
      ).toBeUndefined();
    });
  });

  describe("DatabaseUnavailableError", () => {
    it("should have the correct default properties", () => {
      const error = new DatabaseUnavailableError();

      expect(error).toMatchObject({
        name: "DatabaseUnavailableError",
        message: "Database is temporarily unavailable",
        statusCode: 503,
        code: "DATABASE_UNAVAILABLE",
        isOperational: true,
      });
    });

    it("should inherit from DatabaseError", () => {
      const error = new DatabaseUnavailableError();

      expect(error).toBeInstanceOf(DatabaseError);
    });

    it("should inherit from AppError and Error", () => {
      const error = new DatabaseUnavailableError();

      expect(error).toBeInstanceOf(
        DatabaseUnavailableError
      );

      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    });

    it("should support a custom unavailability message", () => {
      const error = new DatabaseUnavailableError(
        "Database connection timed out"
      );

      expect(error.message).toBe(
        "Database connection timed out"
      );
    });

    it("should distinguish unavailability from a general database error", () => {
      const databaseError = new DatabaseError();
      const unavailableError = new DatabaseUnavailableError();

      expect(databaseError.statusCode).toBe(500);
      expect(unavailableError.statusCode).toBe(503);

      expect(databaseError.code).toBe("DATABASE_ERROR");

      expect(unavailableError.code).toBe(
        "DATABASE_UNAVAILABLE"
      );
    });

    it("should leave details undefined", () => {
      expect(
        new DatabaseUnavailableError().details
      ).toBeUndefined();
    });
  });
});
