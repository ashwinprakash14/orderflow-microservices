import { ValidationError } from "../errors/validation-error";

export async function parseJsonBody(
  request: Request
): Promise<unknown> {
  try {
    return await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ValidationError(
        "Request body contains invalid JSON",
        undefined,
        "INVALID_JSON"
      );
    }

    throw error;
  }
}