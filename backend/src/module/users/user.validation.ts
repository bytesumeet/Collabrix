import { z } from "zod";
import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import { ApiError } from "../../utils/apiError.util";

const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(255, "Email must be at most 255 characters")
  .pipe(z.email("Invalid email address"));

export const registerUserSchema = z.object({
  username: z
    .string({ error: "Username is required" })
    .trim()
    .min(1, "Username is required")
    .max(50, "Username must be at most 50 characters"),
  email: emailSchema,
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

export const loginUserSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),
});

export const verifyEmailParamSchema = z.object({
  token: z
    .string({ error: "Verification token is required" })
    .trim()
    .regex(/^[0-9a-f]{64}$/i, "Invalid verification token"),
});

export const resendVerificationEmailSchema = z.object({
  email: emailSchema,
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;
export type LoginUserInput = z.infer<typeof loginUserSchema>;
export type VerifyEmailParamInput = z.infer<typeof verifyEmailParamSchema>;
export type ResendVerificationEmailInput = z.infer<typeof resendVerificationEmailSchema>;

export function parseValidatedParams<T extends z.ZodType>(
  c: Context,
  schema: T,
): z.infer<T> {
  const parsed = schema.safeParse(c.req.param());
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => ({
      field: issue.path.join(".") || "params",
      reason: issue.message,
    }));
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", errors);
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
    const errors = parsed.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      reason: issue.message,
    }));
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", errors);
  }

  return parsed.data;
}
