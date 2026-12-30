import { AppError } from "./app-error";

type DatabaseErrorCode =
  | "DATABASE_ERROR"
  | "DATABASE_UNAVAILABLE";

type DatabaseStatusCode = 500 | 503;

export class DatabaseError extends AppError {
  constructor(
    message: string = "Database operation failed",
    statusCode: DatabaseStatusCode = 500,
    code: DatabaseErrorCode = "DATABASE_ERROR"
  ) {
    super(message, statusCode, code);
  }
}

export class DatabaseUnavailableError extends DatabaseError {
  constructor(
    message: string = "Database is temporarily unavailable"
  ) {
    super(message, 503, "DATABASE_UNAVAILABLE");
  }
}