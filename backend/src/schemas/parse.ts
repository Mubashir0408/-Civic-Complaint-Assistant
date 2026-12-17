import type { z } from "zod";
import { HttpError } from "../middleware/errors.js";

/** Returns clean data, or throws a 400 error listing the problem with each field. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const name = issue.path.join(".");
    if (name) fields[name] ??= issue.message;
  }
  const isFieldProblem = Object.keys(fields).length > 0;
  const message = isFieldProblem ? "Please check the highlighted fields." : result.error.issues[0]?.message;
  throw new HttpError(400, message ?? "Invalid request", isFieldProblem ? fields : undefined);
}
