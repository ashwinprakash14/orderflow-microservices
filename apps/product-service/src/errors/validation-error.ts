import { AppError } from "./app-error";

import type { ApiErrorDetail } from "../types/api-error";

type ValidationErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_QUERY_PARAMETERS"
  | "INVALID_JSON"
  | "BAD_REQUEST";

export class ValidationError extends AppError {
  constructor(
    message: string = "Validation failed",
    details?: ApiErrorDetail[],
    code: ValidationErrorCode = "VALIDATION_ERROR"
  ) {
    super(message, 400, code, details);
  }
}