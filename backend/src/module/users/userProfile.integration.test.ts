import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { db } from "../../db";
import { usersTable } from "../../db/schema/user.schema";

interface TestUser {
  id: string;
  username: string;
  email: string;
  cookie: string;
}

const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const createdUserIds: string[] = [];

async function createVerifiedUser(
  label: string,
  plainPassword = "TestPass123!",
): Promise<TestUser> {
  const username = `up_${label}_${suffix}`.slice(0, 45);
  const email = `up_${label}_${suffix}@example.com`;
  const passwordHash = await Bun.password.hash(plainPassword, {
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
    .returning({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    });

  createdUserIds.push(user.id);

  const token = await sign(
    {
      sub: user.id,
      email: user.email,
      tokenVersion: 0,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    JWT_ACCESS_TOKEN_SECRET,
  );

  return {
    ...user,
    cookie: `accessToken=${token}`,
  };
}

let userA: TestUser;
let userB: TestUser;

beforeAll(async () => {
  [userA, userB] = await Promise.all([
    createVerifiedUser("a"),
    createVerifiedUser("b"),
  ]);
});

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
  }
});

describe("User Profile & Settings APIs", () => {
  it("allows authenticated user to view profile without exposing password hash", async () => {
    const res = await app.request("/api/v1/users/me", {
      headers: { Cookie: userA.cookie },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.id).toBe(userA.id);
    expect(body.data.username).toBe(userA.username);
    expect(body.data.email).toBe(userA.email);
    expect(body.data.password).toBeUndefined();
    expect(body.data.refreshToken).toBeUndefined();
  });

  it("rejects invalid or duplicate username updates and prevents modifying protected fields", async () => {
    const invalidRes = await app.request("/api/v1/users/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: userA.cookie,
      },
      body: JSON.stringify({ username: "x" }),
    });
    expect(invalidRes.status).toBe(400);

    const duplicateRes = await app.request("/api/v1/users/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: userA.cookie,
      },
      body: JSON.stringify({ username: userB.username }),
    });
    expect(duplicateRes.status).toBe(409);

    const nextUsername = `updated_${suffix}`.slice(0, 45);
    const updateRes = await app.request("/api/v1/users/me", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: userA.cookie,
      },
      body: JSON.stringify({
        username: nextUsername,
        email: "hijacked@example.com",
        isEmailVerified: false,
      }),
    });
    expect(updateRes.status).toBe(200);
    const updateBody = await updateRes.json();
    expect(updateBody.data.username).toBe(nextUsername);
    expect(updateBody.data.email).toBe(userA.email);
    expect(updateBody.data.isEmailVerified).toBe(true);
    expect(updateBody.data.password).toBeUndefined();
  });

  it("enforces current password verification on change-password and preserves login + refresh flow", async () => {
    const wrongRes = await app.request("/api/v1/users/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: userA.cookie,
      },
      body: JSON.stringify({
        previousPassword: "WrongPassword1!",
        newPassword: "NewStrongPassword1!",
      }),
    });
    expect(wrongRes.status).toBe(400);

    const okRes = await app.request("/api/v1/users/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: userA.cookie,
      },
      body: JSON.stringify({
        previousPassword: "TestPass123!",
        newPassword: "NewStrongPassword1!",
      }),
    });
    expect(okRes.status).toBe(200);

    const loginRes = await app.request("/api/v1/users/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: userA.email,
        password: "NewStrongPassword1!",
      }),
    });
    expect(loginRes.status).toBe(200);
    const setCookies = loginRes.headers.getSetCookie();
    const refreshCookie = setCookies.find((c) => c.startsWith("refreshToken="));
    expect(refreshCookie).toBeTruthy();

    const refreshRes = await app.request("/api/v1/users/refresh-token", {
      method: "POST",
      headers: { Cookie: refreshCookie! },
    });
    expect(refreshRes.status).toBe(200);

    // Old access token issued before change-password is immediately revoked
    const oldTokenMeRes = await app.request("/api/v1/users/me", {
      headers: { Cookie: userA.cookie },
    });
    expect(oldTokenMeRes.status).toBe(401);

    // Newly rotated access token works, then is revoked upon logout
    const refreshedCookies = refreshRes.headers.getSetCookie();
    const newAccessCookie = refreshedCookies.find((c) =>
      c.startsWith("accessToken="),
    );
    expect(newAccessCookie).toBeTruthy();

    const newMeRes = await app.request("/api/v1/users/me", {
      headers: { Cookie: newAccessCookie! },
    });
    expect(newMeRes.status).toBe(200);

    const logoutRes = await app.request("/api/v1/users/sign-out", {
      method: "POST",
      headers: { Cookie: newAccessCookie! },
    });
    expect(logoutRes.status).toBe(200);

    const postLogoutMeRes = await app.request("/api/v1/users/me", {
      headers: { Cookie: newAccessCookie! },
    });
    expect(postLogoutMeRes.status).toBe(401);
  });
});
