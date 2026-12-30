import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { AppError } from "../errors/app-error";
import { mapPrismaError } from "./prisma-error-handler";
import { logApiError } from "./error-logger";

import type {
  ErrorLogContext,
} from "./error-logger";

import type {
  ApiErrorCode,
  ApiErrorDetail,
  ApiErrorResponse,
} from "../types/api-error";

interface ApiErrorContext {
  method: string;
  route: string;
}

function createErrorResponse(
  context: ErrorLogContext,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
  details?: ApiErrorDetail[]
): NextResponse<ApiErrorResponse> {
  const response: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
    },
  };

  if (details && details.length > 0) {
    response.error.details = details;
  }

  logApiError({
    ...context,
    statusCode,
    code,
  });

  return NextResponse.json(response, {
    status: statusCode,
    headers: {
      "X-Request-ID": context.requestId,
      "Cache-Control": "no-store",
    },
  });
}

export function handleApiError(
  error: unknown,
  requestContext: ApiErrorContext
): NextResponse<ApiErrorResponse> {
  const context: ErrorLogContext = {
    requestId: randomUUID(),
    method: requestContext.method,
    route: requestContext.route,
  };

  const mappedError = mapPrismaError(error) ?? error;

  if (
    mappedError instanceof AppError &&
    mappedError.isOperational
  ) {
    if (
      mappedError.statusCode === 503 &&
      mappedError.code === "DATABASE_UNAVAILABLE"
    ) {
      return createErrorResponse(
        context,
        503,
        "DATABASE_UNAVAILABLE",
        "Database is temporarily unavailable"
      );
    }

    if (
      mappedError.statusCode === 500 &&
      mappedError.code === "DATABASE_ERROR"
    ) {
      return createErrorResponse(
        context,
        500,
        "DATABASE_ERROR",
        "Database operation failed"
      );
    }

    if (
      Number.isInteger(mappedError.statusCode) &&
      mappedError.statusCode >= 400 &&
      mappedError.statusCode < 500
    ) {
      return createErrorResponse(
        context,
        mappedError.statusCode,
        mappedError.code,
        mappedError.message,
        mappedError.details
      );
    }
  }

  return createErrorResponse(
    context,
    500,
    "INTERNAL_SERVER_ERROR",
    "Internal server error"
  );
}