
import { describe, it, expect } from "vitest";

import { AppError } from "../../../src/errors/app-error";

describe("AppError", () => {
  it("should inherit from JavaScript Error", () => {
    const error = new AppError(
      "Application failure",
      500,
      "INTERNAL_SERVER_ERROR"
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
  });

  it("should preserve the error message", () => {
    const error = new AppError(
      "Application failure",
      500,
      "INTERNAL_SERVER_ERROR"
    );

    expect(error.message).toBe("Application failure");
  });

  it("should assign the correct error name", () => {
    const error = new AppError(
      "Application failure",
      500,
      "INTERNAL_SERVER_ERROR"
    );

    expect(error.name).toBe("AppError");
  });

  it("should preserve the HTTP status code", () => {
    const error = new AppError(
      "Bad request",
      400,
      "BAD_REQUEST"
    );

    expect(error.statusCode).toBe(400);
  });

  it("should preserve the application error code", () => {
    const error = new AppError(
      "Bad request",
      400,
      "BAD_REQUEST"
    );

    expect(error.code).toBe("BAD_REQUEST");
  });

  it("should preserve field-level error details", () => {
    const details = [
      {
        field: "name",
        message: "Name is required",
      },
      {
        field: "price",
        message: "Price must be non-negative",
      },
    ];

    const error = new AppError(
      "Validation failed",
      400,
      "VALIDATION_ERROR",
      details
    );

    expect(error.details).toEqual(details);
  });

  it("should leave details undefined when omitted", () => {
    const error = new AppError(
      "Resource not found",
      404,
      "NOT_FOUND"
    );

    expect(error.details).toBeUndefined();
  });

  it("should be operational by default", () => {
    const error = new AppError(
      "Bad request",
      400,
      "BAD_REQUEST"
    );

    expect(error.isOperational).toBe(true);
  });

  it("should support non-operational errors", () => {
    const error = new AppError(
      "Unexpected application failure",
      500,
      "INTERNAL_SERVER_ERROR",
      undefined,
      false
    );

    expect(error.isOperational).toBe(false);
  });

  it("should contain a stack trace", () => {
    const error = new AppError(
      "Application failure",
      500,
      "INTERNAL_SERVER_ERROR"
    );

    expect(error.stack).toBeDefined();
    expect(error.stack).toContain(
      "AppError: Application failure"
    );
  });

  it("should preserve the subclass name and prototype", () => {
    class CustomError extends AppError {
      constructor() {
        super("Custom failure", 400, "BAD_REQUEST");
      }
    }

    const error = new CustomError();

    expect(error.name).toBe("CustomError");
    expect(error).toBeInstanceOf(CustomError);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(Object.getPrototypeOf(error)).toBe(
      CustomError.prototype
    );
  });

  it("should be throwable and catchable", () => {
    const error = new AppError(
      "Application failure",
      500,
      "INTERNAL_SERVER_ERROR"
    );

    expect(() => {
      throw error;
    }).toThrow(AppError);
  });
});
