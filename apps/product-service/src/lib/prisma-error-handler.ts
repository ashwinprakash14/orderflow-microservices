import { Prisma } from "../generated/prisma/client";

import { AppError } from "../errors/app-error";
import { ValidationError } from "../errors/validation-error";
import { NotFoundError } from "../errors/not-found-error";
import { ConflictError } from "../errors/conflict-error";

import {
  DatabaseError,
  DatabaseUnavailableError,
} from "../errors/database-error";

const databaseUnavailableCodes = new Set([
  "P1001",
  "P1002",
  "P1017",
  "P2024",
]);

export function mapPrismaError(
  error: unknown
): AppError | undefined {

      // Temporary database error diagnostics.
  if (error instanceof Error) {
    const diagnostic = error as Error & {
      code?: unknown;
      errorCode?: unknown;
      meta?: {
        driverAdapterError?: {
          cause?: {
            kind?: unknown;
            originalCode?: unknown;
          };
        };
      };
      cause?: {
        code?: unknown;
        kind?: unknown;
      };
    };

    console.warn("[PRISMA_DIAGNOSTIC]", {
      name: diagnostic.name,
      code: diagnostic.code,
      errorCode: diagnostic.errorCode,
      adapterKind: diagnostic.meta?.driverAdapterError?.cause?.kind,
      adapterCode: diagnostic.meta?.driverAdapterError?.cause?.originalCode,
      causeCode: diagnostic.cause?.code,
      causeKind: diagnostic.cause?.kind,
    });
  }
  // Preserve existing application exceptions.
  if (error instanceof AppError) {
    return error;
  }

  // Handle known Prisma request errors.
  if (
    error instanceof Prisma.PrismaClientKnownRequestError
  ) {
    if (databaseUnavailableCodes.has(error.code)) {
      return new DatabaseUnavailableError();
    }

    switch (error.code) {
      case "P2000":
        return new ValidationError(
          "A provided value exceeds the allowed length"
        );

      case "P2002":
        return new ConflictError(
          "A resource with the same unique value already exists"
        );

      case "P2003":
        return new ConflictError(
          "The operation conflicts with a related resource"
        );

      case "P2025":
        return new NotFoundError(
          "Required resource not found"
        );

      default:
        return new DatabaseError();
    }
  }

  // Handle database initialization failures.
  if (
    error instanceof Prisma.PrismaClientInitializationError
  ) {
    if (
      error.errorCode &&
      databaseUnavailableCodes.has(error.errorCode)
    ) {
      return new DatabaseUnavailableError();
    }

    return new DatabaseError();
  }

  // Handle other recognized Prisma exceptions.
  if (
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientValidationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    return new DatabaseError();
  }

  // Unrecognized errors are handled by the centralized fallback.
  return undefined;
}