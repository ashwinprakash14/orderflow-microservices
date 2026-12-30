import { ValidationError } from "../errors/validation-error";

import {
  validateProductQuery,
} from "../validators/product-query-validator";

import type { ProductQuery } from "../types/product-query";

export function parseProductQuery(
  params: URLSearchParams
): ProductQuery {
  const result = validateProductQuery(params);

  if (!result.success) {
    const message =
      result.message.startsWith("Unsupported query parameter:") ||
      result.message.startsWith("Duplicate query parameter:")
        ? "Unsupported or duplicate query parameter"
        : result.message;

    throw new ValidationError(
      message,
      undefined,
      "INVALID_QUERY_PARAMETERS"
    );
  }

  return result.data;
}