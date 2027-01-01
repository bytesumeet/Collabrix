import { z } from "zod";

const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);

const envSchema = z.object({
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65535).default(3000),
  ),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_TOKEN_SECRET: z.string().min(1, "JWT_ACCESS_TOKEN_SECRET is required"),
  JWT_REFRESH_TOKEN_SECRET: z.string().min(1, "JWT_REFRESH_TOKEN_SECRET is required"),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),
  RESEND_VERIFY_EMAIL_TEMPLATE_ID: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  RESEND_RESET_PASSWORD_TEMPLATE_ID: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  RESEND_INVITATION_TEMPLATE_ID: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  RESEND_EMAIL_FROM: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default("Collabrix <noreply@sumits.dev>"),
  ),
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(["development", "test", "production"]).default("development"),
  ),
  APP_URL: z.preprocess(
    emptyToUndefined,
    z
      .url("APP_URL must be a valid URL")
      .default("http://localhost:3000")
      .transform((val) => val.replace(/\/+$/, "")),
  ),
  CORS_ORIGIN: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default("http://localhost:5173"),
  ),
  TRUST_PROXY: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .default("false")
      .transform((val) => val === "true"),
  ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const formattedErrors = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment variables: ${formattedErrors}`);
}

export const {
  PORT,
  DATABASE_URL,
  JWT_ACCESS_TOKEN_SECRET,
  JWT_REFRESH_TOKEN_SECRET,
  RESEND_VERIFY_EMAIL_TEMPLATE_ID,
  RESEND_RESET_PASSWORD_TEMPLATE_ID,
  RESEND_INVITATION_TEMPLATE_ID,
  RESEND_API_KEY,
  RESEND_EMAIL_FROM,
  NODE_ENV,
  APP_URL,
  CORS_ORIGIN,
  TRUST_PROXY,
} = parsedEnv.data;
