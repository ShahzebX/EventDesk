import { AppError } from "../middleware/errorHandler.js";

export function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError(result.error.issues[0].message, 400);
  return result.data;
}
