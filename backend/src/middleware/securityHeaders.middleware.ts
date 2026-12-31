import type { MiddlewareHandler } from "hono";
import { NODE_ENV } from "../config/env";

const IS_PRODUCTION = NODE_ENV === "production";

/**
 * Applies defensive HTTP security headers to all backend API responses.
 *
 * The backend serves JSON and SSE (no HTML documents), so a strict CSP with
 * `default-src 'none'` is safe and does not affect Next.js frontend rendering.
 */
export const securityHeadersMiddleware: MiddlewareHandler = async (c, next) => {
  await next();

  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  c.header(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );

  if (IS_PRODUCTION) {
    c.header(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
};
