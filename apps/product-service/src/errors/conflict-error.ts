import { AppError } from "./app-error";

import type { ApiErrorDetail } from "../types/api-error";

export class ConflictError extends AppError {
  constructor(
    message: string = "Resource conflict",
    details?: ApiErrorDetail[]
  ) {
    super(message, 409, "CONFLICT", details);
  }
}