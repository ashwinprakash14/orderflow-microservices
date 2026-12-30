import { AppError } from "./app-error";

type NotFoundErrorCode =
  | "NOT_FOUND"
  | "PRODUCT_NOT_FOUND";

export class NotFoundError extends AppError {
  constructor(
    message: string = "Resource not found",
    code: NotFoundErrorCode = "NOT_FOUND"
  ) {
    super(message, 404, code);
  }
}