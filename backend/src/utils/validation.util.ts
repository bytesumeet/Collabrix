import { z } from "zod";
import type { Context } from "hono";
import { STATUS_CODES } from "../constants";
import { ApiError } from "./apiError.util";

function formatZodIssues(error: z.ZodError, fallbackField: string) {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || fallbackField,
    reason: issue.message,
  }));
}

export function parseValidatedParams<T extends z.ZodType>(
  c: Context,
  schema: T,
): z.infer<T> {
  const parsed = schema.safeParse(c.req.param());
  if (!parsed.success) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Validation failed",
      formatZodIssues(parsed.error, "params"),
    );
  }

  return parsed.data;
}

export async function parseValidatedBody<T extends z.ZodType>(
  c: Context,
  schema: T,
): Promise<z.infer<T>> {
  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invalid JSON payload");
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Validation failed",
      formatZodIssues(parsed.error, "body"),
    );
  }

  return parsed.data;
}
