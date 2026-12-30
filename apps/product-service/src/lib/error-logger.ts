import type { ApiErrorCode } from "../types/api-error";

export interface ErrorLogContext {
  requestId: string;
  method: string;
  route: string;
}

interface ErrorLogEntry extends ErrorLogContext {
  statusCode: number;
  code: ApiErrorCode;
}

export function logApiError(
  entry: ErrorLogEntry
): void {
  const level =
    entry.statusCode >= 500 ? "error" : "warn";

  const log = {
    timestamp: new Date().toISOString(),
    level,
    service: "product-service",
    event: "api_request_failed",
    requestId: entry.requestId,
    method: entry.method,
    route: entry.route,
    statusCode: entry.statusCode,
    code: entry.code,
  };

  const serializedLog = JSON.stringify(log);

  if (level === "error") {
    console.error(serializedLog);
  } else {
    console.warn(serializedLog);
  }
}