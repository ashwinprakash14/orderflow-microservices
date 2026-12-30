import { z } from "zod";

import { ValidationError } from "../errors/validation-error";

export function validateSchema<T>(
  schema: z.ZodType<T>,
  input: unknown
): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.map(String).join(".") || "body",
      message: issue.message,
    }));

    throw new ValidationError(
      "Request validation failed",
      details
    );
  }

  return result.data;
}