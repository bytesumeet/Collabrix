import type { Context } from "hono";
import { sign, verify } from "hono/jwt";
import { eq, or } from "drizzle-orm";
import { setCookie, deleteCookie, getCookie } from "hono/cookie";
import { usersTable } from "../../db/schema/user.schema";
import type { IUser, INewUser } from "../../db/schema/user.schema";
import { STATUS_CODES } from "../../constants";
import { db } from "../../db";
import { JWT_ACCESS_TOKEN_SECRET, JWT_REFRESH_TOKEN_SECRET } from "../../config/env";
import type { AppEnv } from "../../types/hono";
import { ApiError } from "../../utils/apiError.util";
import { ApiResponse } from "../../utils/apiResponse.util";

async function generateAccessAndRefreshToken(
  userId: string,
): Promise<{ accessToken: string; refreshToken: string }> {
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
    throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Failed to generate token");
  }
  const now = Math.floor(Date.now() / 1000);
  const accessToken = await sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      exp: now + 60 * 60, // 1hr
    },
    JWT_ACCESS_TOKEN_SECRET,
    "HS256",
  );
  const refreshToken = await sign(
    {
      sub: user.id,
      exp: now + 60 * 60 * 24 * 90, // 90days
    },
    JWT_REFRESH_TOKEN_SECRET,
    "HS256",
  );
  return { accessToken, refreshToken };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email: string | undefined): string {
  if (!email) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", {
      field: "email",
      reason: "Email is required",
    });
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", {
      field: "email",
      reason: "Invalid email address",
    });
  }
  return email;
}

export const registerUser = async (c: Context) => {
  const { username, email, password } = await c.req.json<{
    username?: string;
    email?: string;
    password?: string;
  }>();

  if (!username) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", {
      field: "username",
      reason: "Username is required",
    });
  }
  const validEmail = validateEmail(email);
  if (!password) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", {
      field: "password",
      reason: "Password is required",
    });
  }

  const userExist = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, validEmail)));

  if (userExist.length > 0) {
    if (userExist[0].username === username) {
      throw new ApiError(STATUS_CODES.CONFLICT, "User already exists with this username", {
        field: "username",
        reason: "Username is already taken",
      });
    }
    if (userExist[0].email === validEmail) {
      throw new ApiError(STATUS_CODES.CONFLICT, "User already exists with this email", {
        field: "email",
        reason: "Email is already registered",
      });
    }
  }

  const hashedPassword = await Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 19456, // 19 MiB,
    timeCost: 2,
  });
  const newUser: INewUser = {
    username,
    email: validEmail,
    password: hashedPassword,
  };
  const [user] = await db.insert(usersTable).values(newUser).returning({
    id: usersTable.id,
    username: usersTable.username,
    email: usersTable.email,
    isEmailVerified: usersTable.isEmailVerified,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, "User created successfully", user),
    STATUS_CODES.CREATED,
  );
};

export const loginUser = async (c: Context) => {
  const { email, password } = await c.req.json<{ email?: string; password?: string }>();
  const validEmail = validateEmail(email);
  if (!password) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Validation failed", {
      field: "password",
      reason: "Password is required",
    });
  }

  const user: IUser[] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, validEmail))
    .limit(1);
  if (user.length <= 0) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Invalid credentials");
  }

  const passwordValid = await Bun.password.verify(password, user[0].password);
  if (!passwordValid) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Invalid credentials");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user[0].id);
  await db.update(usersTable).set({ refreshToken }).where(eq(usersTable.id, user[0].id));
  setCookie(c, "accessToken", accessToken, {
    httpOnly: true,
    secure: false, // later it will be true
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60,
  });
  setCookie(c, "refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Login successful", {
      id: user[0].id,
      username: user[0].username,
      email: user[0].email,
      isEmailVerified: user[0].isEmailVerified,
    }),
    STATUS_CODES.OK,
  );
};

export const currentUser = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  return c.json(
    new ApiResponse(STATUS_CODES.OK, "User fetched successfully", user),
    STATUS_CODES.OK,
  );
};

export const logoutUser = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  await db
    .update(usersTable)
    .set({ refreshToken: null })
    .where(eq(usersTable.id, user.id));
  
  deleteCookie(c, "accessToken", { path: "/" });
  deleteCookie(c, "refreshToken", { path: "/" });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Logout successful"),
    STATUS_CODES.OK
  );
};

export const refreshAccessToken = async (c: Context) => {
  const incomingRefreshToken = getCookie(c, "refreshToken") as string;
  if (!incomingRefreshToken) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }
  const decodedTokenInfo = await verify(incomingRefreshToken, JWT_REFRESH_TOKEN_SECRET, "HS256");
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
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user || user.refreshToken !== incomingRefreshToken) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }
  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(userId);
  await db.update(usersTable).set({ refreshToken }).where(eq(usersTable.id, user.id));
  setCookie(c, "accessToken", accessToken, {
    httpOnly: true,
    secure: false, // later it will be true
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60,
  });
  setCookie(c, "refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return c.json(new ApiResponse(STATUS_CODES.OK, "Token has been refreshed successfully"));
};
