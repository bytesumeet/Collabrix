import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_REFRESH_TOKEN_SECRET } from "../../config/env";
import { db } from "../../db";
import { usersTable } from "../../db/schema/user.schema";
import {
  hashRefreshToken,
  resetPasswordService,
} from "./user.service";

const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const createdUserIds: string[] = [];

function extractCookie(res: Response, name: string): string {
  const cookie = res.headers
    .getSetCookie()
    .find((entry) => entry.startsWith(`${name}=`));
  if (!cookie) {
    throw new Error(`Missing cookie ${name}`);
  }
  return cookie.split(";")[0];
}

function cookieValue(cookiePair: string): string {
  return cookiePair.slice(cookiePair.indexOf("=") + 1);
}

let userId: string;
let email: string;
let password = "InitialStrongPassword1!";

beforeAll(async () => {
  email = `ah_${suffix}@example.com`;
  const username = `ah_${suffix}`.slice(0, 45);
  const passwordHash = await Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 19456,
    timeCost: 2,
  });

  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      email,
      password: passwordHash,
      isEmailVerified: true,
    })
    .returning({ id: usersTable.id });

  userId = user.id;
  createdUserIds.push(userId);
});

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
  }
});

describe("Refresh Token Storage & Auth Hardening", () => {
  it("stores SHA-256 hash on login, rotates atomically, rejects replay and concurrent reuse", async () => {
    const loginRes = await app.request("/api/v1/users/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    expect(loginRes.status).toBe(200);
    const loginBody = await loginRes.json();
    expect(loginBody.data.refreshToken).toBeUndefined();
    expect(loginBody.data.password).toBeUndefined();

    const refreshCookie1 = extractCookie(loginRes, "refreshToken");
    const rawRefresh1 = cookieValue(refreshCookie1);

    // Stored DB value must be SHA-256 hex digest, NOT raw JWT
    const [afterLogin] = await db
      .select({ refreshToken: usersTable.refreshToken })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    expect(afterLogin.refreshToken).toBe(hashRefreshToken(rawRefresh1));
    expect(afterLogin.refreshToken).not.toBe(rawRefresh1);
    expect(afterLogin.refreshToken).toMatch(/^[0-9a-f]{64}$/);

    // Concurrent refresh with the same token: exactly one succeeds
    const [r1, r2] = await Promise.all([
      app.request("/api/v1/users/refresh-token", {
        method: "POST",
        headers: { Cookie: refreshCookie1 },
      }),
      app.request("/api/v1/users/refresh-token", {
        method: "POST",
        headers: { Cookie: refreshCookie1 },
      }),
    ]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 401]);

    const winner = r1.status === 200 ? r1 : r2;
    const refreshCookie2 = extractCookie(winner, "refreshToken");
    const rawRefresh2 = cookieValue(refreshCookie2);
    expect(rawRefresh2).not.toBe(rawRefresh1);

    const [afterRotate] = await db
      .select({ refreshToken: usersTable.refreshToken })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    expect(afterRotate.refreshToken).toBe(hashRefreshToken(rawRefresh2));

    // Replay of old refresh token must fail
    const replayRes = await app.request("/api/v1/users/refresh-token", {
      method: "POST",
      headers: { Cookie: refreshCookie1 },
    });
    expect(replayRes.status).toBe(401);

    // Logout clears stored hash
    const accessCookie2 = extractCookie(winner, "accessToken");
    const logoutRes = await app.request("/api/v1/users/sign-out", {
      method: "POST",
      headers: { Cookie: accessCookie2 },
    });
    expect(logoutRes.status).toBe(200);

    const [afterLogout] = await db
      .select({ refreshToken: usersTable.refreshToken })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    expect(afterLogout.refreshToken).toBeNull();
  });

  it("transparently upgrades legacy plaintext refresh tokens to SHA-256 on refresh", async () => {
    const [current] = await db
      .select({ tokenVersion: usersTable.tokenVersion })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    const legacyJwt = await sign(
      {
        sub: userId,
        tokenVersion: current.tokenVersion,
        exp: Math.floor(Date.now() / 1000) + 3600,
      },
      JWT_REFRESH_TOKEN_SECRET,
      "HS256",
    );

    // Simulate pre-migration plaintext JWT in DB
    await db
      .update(usersTable)
      .set({ refreshToken: legacyJwt })
      .where(eq(usersTable.id, userId));

    const refreshRes = await app.request("/api/v1/users/refresh-token", {
      method: "POST",
      headers: { Cookie: `refreshToken=${legacyJwt}` },
    });
    expect(refreshRes.status).toBe(200);

    const newRefreshCookie = extractCookie(refreshRes, "refreshToken");
    const newRaw = cookieValue(newRefreshCookie);

    const [afterUpgrade] = await db
      .select({ refreshToken: usersTable.refreshToken })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    expect(afterUpgrade.refreshToken).toBe(hashRefreshToken(newRaw));
    expect(afterUpgrade.refreshToken).toMatch(/^[0-9a-f]{64}$/);
  });

  it("invalidates stored refresh token on password reset", async () => {
    const rawResetToken = "a".repeat(64);
    const hashedResetToken = Bun.CryptoHasher.hash("sha256", rawResetToken, "hex");

    await db
      .update(usersTable)
      .set({
        forgotPasswordToken: hashedResetToken,
        forgotPasswordTokenExpiry: new Date(Date.now() + 15 * 60 * 1000),
      })
      .where(eq(usersTable.id, userId));

    const nextPassword = "ResetStrongPassword2!";
    await resetPasswordService(rawResetToken, { password: nextPassword });
    password = nextPassword;

    const [afterReset] = await db
      .select({
        refreshToken: usersTable.refreshToken,
        forgotPasswordToken: usersTable.forgotPasswordToken,
      })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    expect(afterReset.refreshToken).toBeNull();
    expect(afterReset.forgotPasswordToken).toBeNull();
  });

  it("preserves account creation and reports emailSent: false when verification email fails on sign-up", async () => {
    const signupEmail = `ah_signup_${suffix}@example.com`;
    const signupUsername = `ahs_${suffix}`.slice(0, 45);

    const res = await app.request("/api/v1/users/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: signupUsername,
        email: signupEmail,
        password: "SignupPassword1!",
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.email).toBe(signupEmail);
    expect(body.data.emailSent).toBe(false);
    expect(body.message).toContain("could not send the verification email");
    expect(body.data.password).toBeUndefined();
    expect(body.data.refreshToken).toBeUndefined();

    createdUserIds.push(body.data.id);
  });
});
