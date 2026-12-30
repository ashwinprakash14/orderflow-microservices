// Supported application error codes
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_QUERY_PARAMETERS"
  | "INVALID_JSON"
  | "BAD_REQUEST"
  | "PRODUCT_NOT_FOUND"
  | "NOT_FOUND"
  | "CONFLICT"
  | "DATABASE_ERROR"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_SERVER_ERROR";

// Individual field-level validation error
export interface ApiErrorDetail {
  field: string;
  message: string;
}

// Standardized API error information
export interface ApiError {
  code: ApiErrorCode;
  message: string;
  details?: ApiErrorDetail[];
}

// Standardized API error response
export interface ApiErrorResponse {
  success: false;
  error: ApiError;
}