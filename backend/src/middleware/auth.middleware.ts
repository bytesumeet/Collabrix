import type { Context, Next } from "hono";
import { eq } from "drizzle-orm";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import type { AppEnv } from "../types/hono";
import { db } from "../db";
import { usersTable } from "../db/schema/user.schema";
import { STATUS_CODES } from "../constants";
import { JWT_ACCESS_TOKEN_SECRET } from "../config/env";
import { ApiError } from "../utils/apiError.util";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractAccessToken(c: Context): string | undefined {
  const cookieToken = getCookie(c, "accessToken");
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = c.req.header("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    return token || undefined;
  }

  return undefined;
}

export const authMiddleware = async (c: Context<AppEnv>, next: Next) => {
  const incomingAccessToken = extractAccessToken(c);
  if (!incomingAccessToken) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  let decodedTokenInfo: Record<string, unknown>;
  try {
    decodedTokenInfo = await verify(incomingAccessToken, JWT_ACCESS_TOKEN_SECRET, "HS256");
  } catch {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  if (
    typeof decodedTokenInfo.exp !== "number" ||
    decodedTokenInfo.exp <= Math.floor(Date.now() / 1000) // seconds
  ) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  const userId = decodedTokenInfo.sub;
  if (typeof userId !== "string" || !UUID_REGEX.test(userId)) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
      tokenVersion: usersTable.tokenVersion,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  const tokenVersion = decodedTokenInfo.tokenVersion;
  if (typeof tokenVersion !== "number" || tokenVersion !== user.tokenVersion) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized Request");
  }

  c.set("user", {
    id: user.id,
    username: user.username,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  });
  c.set("tokenExp", decodedTokenInfo.exp);
  await next();
};
