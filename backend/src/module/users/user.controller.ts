import type { Context } from "hono";
import { sign } from "hono/jwt";
import { eq, or } from "drizzle-orm";
import { setCookie, deleteCookie } from "hono/cookie";
import { usersTable } from "../../db/schema/user.schema";
import type { IUser, INewUser } from "../../db/schema/user.schema";
import { STATUS_CODES } from "../../constants";
import { db } from "../../db";
import { JWT_ACCESS_TOKEN_SECRET, JWT_REFRESH_TOKEN_SECRET } from "../../config/env";
import type { AppEnv } from "../../types/hono";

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
    throw Error("Failed to generate token");
  }
  const now = Math.floor(Date.now() / 1000);
  const accessToken = await sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      exp: now + 60 * 15,
    },
    JWT_ACCESS_TOKEN_SECRET,
    "HS256",
  );
  const refreshToken = await sign(
    {
      sub: user.id,
      exp: now + 60 * 60 * 24 * 10, // 10days
    },
    JWT_REFRESH_TOKEN_SECRET,
    "HS256",
  );
  return { accessToken, refreshToken };
}

export const registerUser = async (c: Context) => {
  try {
    const { username, email, password } = await c.req.json<{
      username: string;
      email: string;
      password: string;
    }>();
    if (!username || !email || !password) {
      return c.json(
        {
          statusCode: STATUS_CODES.BAD_REQUEST,
          message: "Some cridentials are missing",
          data: null,
        },
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const userExist = await db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
      })
      .from(usersTable)
      .where(or(eq(usersTable.username, username), eq(usersTable.email, email)));
    if (userExist.length > 0) {
      if (userExist[0].username === username) {
        return c.json(
          {
            statusCode: STATUS_CODES.CONFLICT,
            message: "User already exist with this username",
            data: null,
          },
          STATUS_CODES.CONFLICT,
        );
      }
      if (userExist[0].email === email) {
        return c.json(
          {
            statusCode: STATUS_CODES.CONFLICT,
            message: "User already exist with this email",
            data: null,
          },
          STATUS_CODES.CONFLICT,
        );
      }
    }
    const hashedPassword = await Bun.password.hash(password, {
      algorithm: "argon2id",
      memoryCost: 19456, // 19 MiB,
      timeCost: 2,
    });
    const newUser: INewUser = {
      username,
      email,
      password: hashedPassword,
    };
    const [user] = await db.insert(usersTable).values(newUser).returning({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
    });
    return c.json(
      {
        statusCode: STATUS_CODES.CREATED,
        message: "User created successfully",
        data: user,
      },
      STATUS_CODES.CREATED,
    );
  } catch (error: unknown) {
    return c.json({});
  }
};

export const loginUser = async (c: Context) => {
  try {
    const { email, password } = await c.req.json<{ email: string; password: string }>();
    if (!email || !password) {
      return c.json(
        {
          statusCode: STATUS_CODES.BAD_REQUEST,
          message: "Some cridentials are missing",
          data: null,
        },
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const user: IUser[] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    if (user.length <= 0) {
      return c.json(
        {
          statusCode: STATUS_CODES.BAD_REQUEST,
          message: "Invalid Cridentials",
          data: null,
        },
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const passwordValid = await Bun.password.verify(password, user[0].password);
    if (!passwordValid) {
      return c.json(
        {
          statusCode: STATUS_CODES.UNAUTHORIZED,
          message: "Invalid Cridentials",
          data: null,
        },
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user[0].id);
    await db.update(usersTable).set({ refreshToken }).where(eq(usersTable.id, user[0].id));
    setCookie(c, "accessToken", accessToken, {
      httpOnly: true,
      secure: false, // later it will be true
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 15,
    });
    setCookie(c, "refreshToken", refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 10,
    });
    return c.json(
      {
        statusCode: STATUS_CODES.OK,
        message: "Login successful",
        data: {
          id: user[0].id,
          username: user[0].username,
          email: user[0].email,
          isEmailVerified: user[0].isEmailVerified,
        },
      },
      STATUS_CODES.OK,
    );
  } catch (error: unknown) {
    console.error("Login error:", error);

    return c.json(
      {
        statusCode: STATUS_CODES.INTERNAL_SERVER_ERROR,
        message: "Internal server error",
        data: null,
      },
      STATUS_CODES.INTERNAL_SERVER_ERROR,
    );
  }
};

export const currentUser = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  return c.json({
    statusCode: STATUS_CODES.OK,
    message: "user fetched successfully",
    data: user,
  });
};

export const logoutUser = async (c: Context<AppEnv>) => {}