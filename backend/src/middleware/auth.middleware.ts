import type { Context, Next } from "hono";
import { eq } from "drizzle-orm";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";
import type { AppEnv } from "../types/hono";
import { db } from "../db";
import { usersTable } from "../db/schema/user.schema";
import { STATUS_CODES } from "../constants";
import { JWT_REFRESH_TOKEN_SECRET } from "../config/env";

export const authMiddleware = async (c: Context<AppEnv>, next: Next) => {
  try {
    const incomingToken: string = getCookie(c, "refreshToken") as string;
    if (!incomingToken) {
      return c.json(
        { statusCode: STATUS_CODES.UNAUTHORIZED, message: "Unauthorized: Token missing" },
        STATUS_CODES.UNAUTHORIZED,
      );
    }
    const decodedTokenInfo = await verify(incomingToken, JWT_REFRESH_TOKEN_SECRET, "HS256");
    const userId: unknown = decodedTokenInfo?.sub;
    console.log(userId);
    if (typeof userId !== "string") {
      return c.json(
        { statusCode: STATUS_CODES.UNAUTHORIZED, message: "Invalid token payload" },
        STATUS_CODES.UNAUTHORIZED,
      );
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
      return c.json(
        { statusCode: STATUS_CODES.UNAUTHORIZED, message: "User not found" },
        STATUS_CODES.UNAUTHORIZED,
      );
    }
    c.set("user", user);
    await next();
  } catch (error: unknown) {
    if (error instanceof Error) {
      return c.json({
        statusCode: STATUS_CODES.INTERNAL_SERVER_ERROR,
        message: "Failed to verify the authentication token",
        data: null,
      });
    }
  }
};
