import type { Context, Next } from "hono";
import { eq } from "drizzle-orm";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import type { AppEnv } from "../types/hono";
import { db } from "../db";
import { usersTable } from "../db/schema/user.schema";
import { STATUS_CODES } from "../constants";
import { JWT_REFRESH_TOKEN_SECRET } from "../config/env";
import { ApiError } from "../utils/apiError.util";

export const authMiddleware = async (c: Context<AppEnv>, next: Next) => {
  try {
    const incomingAccessToken: string = getCookie(c, "accessToken") as string;
    // const incomingRefreshToken: string = getCookie(c, "refreshToken") as string
    if (!incomingAccessToken) {
      throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
    }
    const decodedTokenInfo = await verify(incomingAccessToken, JWT_REFRESH_TOKEN_SECRET, "HS256");
    if (
      typeof decodedTokenInfo.exp !== "number" ||
      decodedTokenInfo.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
    }
    const userId: unknown = decodedTokenInfo?.sub;
    if (typeof userId !== "string") {
      throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
    }
    const [user] = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
        isEmailVerified: usersTable.isEmailVerified,
      })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    if (!user) {
      throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
    }
    c.set("user", user);
    await next();
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Failed to verify the authentication token");
  }
};
