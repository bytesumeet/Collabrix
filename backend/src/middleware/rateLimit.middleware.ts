import type { Context, MiddlewareHandler } from "hono";
import { TRUST_PROXY } from "../config/env";
import { STATUS_CODES } from "../constants";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  /** Logical name of the limiter bucket (e.g. "sign-in"). */
  name: string;
  /** Maximum requests allowed within windowMs per client key. */
  max: number;
  /** Window duration in milliseconds. */
  windowMs: number;
  /** Override proxy trust (defaults to TRUST_PROXY env config). */
  trustProxy?: boolean;
  /** Optional custom key extractor (used mainly for testing). */
  keyGenerator?: (c: Context) => string;
}

export function extractClientKey(c: Context, trustProxy = TRUST_PROXY): string {
  if (trustProxy) {
    const forwardedFor = c.req.header("x-forwarded-for");
    if (forwardedFor) {
      const firstIp = forwardedFor.split(",")[0]?.trim();
      if (firstIp) return firstIp;
    }

    const realIp = c.req.header("x-real-ip")?.trim();
    if (realIp) return realIp;
  }

  // Bun/Hono may expose the socket address via c.env when not using app.request()
  const env = c.env as { remoteAddress?: string } | undefined;
  if (typeof env?.remoteAddress === "string" && env.remoteAddress.length > 0) {
    return env.remoteAddress;
  }

  // Do not fall back to spoofable forwarding headers when TRUST_PROXY is false.
  return "direct-client";
}

/**
 * In-memory fixed-window rate limiter middleware.
 *
 * Deployment limitation: state is stored in the Node/Bun process memory and is
 * NOT shared across multiple backend replicas. If deploying horizontally, move
 * rate limiting to a shared edge proxy or distributed store.
 */
export function createRateLimiter(options: RateLimitOptions): MiddlewareHandler {
  const buckets = new Map<string, RateLimitBucket>();
  const { name, max, windowMs, trustProxy = TRUST_PROXY, keyGenerator } = options;

  const sweepIntervalMs = Math.max(windowMs, 60_000);
  const sweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, sweepIntervalMs);
  // Allow Bun/Node process to exit even if timer is active
  if (typeof sweepTimer === "object" && sweepTimer && "unref" in sweepTimer) {
    (sweepTimer as { unref: () => void }).unref();
  }

  return async (c, next) => {
    const clientKey = keyGenerator
      ? keyGenerator(c)
      : extractClientKey(c, trustProxy);
    const bucketKey = `${name}:${clientKey}`;
    const now = Date.now();

    let bucket = buckets.get(bucketKey);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(bucketKey, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    const resetSeconds = Math.ceil(bucket.resetAt / 1000);

    c.header("X-RateLimit-Limit", String(max));
    c.header("X-RateLimit-Remaining", String(remaining));
    c.header("X-RateLimit-Reset", String(resetSeconds));

    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      c.header("Retry-After", String(retryAfterSeconds));
      return c.json(
        {
          statusCode: STATUS_CODES.TOO_MANY_REQUESTS,
          message: "Too many requests. Please try again later.",
          data: { retryAfterSeconds },
          success: false,
        },
        STATUS_CODES.TOO_MANY_REQUESTS,
      );
    }

    await next();
  };
}
