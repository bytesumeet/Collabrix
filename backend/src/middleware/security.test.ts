import { describe, expect, it } from "bun:test";
import { Hono } from "hono";
import app from "../app";
import {
  createRateLimiter,
  extractClientKey,
} from "./rateLimit.middleware";
import { realtimeHub } from "../module/realtime/realtime.hub";

describe("HTTP Rate Limiter Middleware", () => {
  it("returns 429 with consistent body and Retry-After header after limit is exceeded", async () => {
    const testApp = new Hono();
    testApp.post(
      "/limited",
      createRateLimiter({
        name: "test-limited",
        max: 2,
        windowMs: 60_000,
        keyGenerator: () => "client-1",
      }),
      (c) => c.json({ success: true }, 200),
    );

    const res1 = await testApp.request("/limited", { method: "POST" });
    expect(res1.status).toBe(200);
    expect(res1.headers.get("X-RateLimit-Limit")).toBe("2");
    expect(res1.headers.get("X-RateLimit-Remaining")).toBe("1");

    const res2 = await testApp.request("/limited", { method: "POST" });
    expect(res2.status).toBe(200);
    expect(res2.headers.get("X-RateLimit-Remaining")).toBe("0");

    const res3 = await testApp.request("/limited", { method: "POST" });
    expect(res3.status).toBe(429);
    expect(Number(res3.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    const body = await res3.json();
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(429);
    expect(typeof body.data.retryAfterSeconds).toBe("number");
  });

  it("ignores spoofed X-Forwarded-For headers when trustProxy is false and trusts leftmost IP when true", async () => {
    const testApp = new Hono();
    testApp.get("/untrusted", (c) => c.text(extractClientKey(c, false)));
    testApp.get("/trusted", (c) => c.text(extractClientKey(c, true)));

    const untrustedRes = await testApp.request("/untrusted", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        "x-real-ip": "9.9.9.9",
      },
    });
    expect(await untrustedRes.text()).toBe("direct-client");

    const trustedRes = await testApp.request("/trusted", {
      headers: {
        "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      },
    });
    expect(await trustedRes.text()).toBe("203.0.113.10");
  });
});

describe("HTTP Security Headers", () => {
  it("applies defensive security headers on backend API responses", async () => {
    const res = await app.request("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(res.headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(res.headers.get("Content-Security-Policy")).toContain(
      "default-src 'none'",
    );
  });
});

describe("RealtimeHub Graceful Shutdown", () => {
  it("closes active clients, rejects new registrations during shutdown, and can reset", () => {
    let closedA = false;
    let closedB = false;
    let closedNew = false;

    realtimeHub.register({
      id: "shutdown-client-a",
      userId: "user-shutdown-1",
      send: () => {},
      close: () => {
        closedA = true;
      },
    });
    realtimeHub.register({
      id: "shutdown-client-b",
      userId: "user-shutdown-2",
      send: () => {},
      close: () => {
        closedB = true;
      },
    });

    try {
      realtimeHub.beginShutdown();
      expect(realtimeHub.isShuttingDown()).toBe(true);
      expect(closedA).toBe(true);
      expect(closedB).toBe(true);
      expect(realtimeHub.getConnectedUserCount()).toBe(0);

      // New registration during shutdown is immediately closed and not tracked
      realtimeHub.register({
        id: "shutdown-client-new",
        userId: "user-shutdown-3",
        send: () => {},
        close: () => {
          closedNew = true;
        },
      });
      expect(closedNew).toBe(true);
      expect(realtimeHub.getConnectedUserCount()).toBe(0);
    } finally {
      realtimeHub.resetShutdownForTest();
    }

    expect(realtimeHub.isShuttingDown()).toBe(false);
  });
});
