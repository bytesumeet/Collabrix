import { Context } from "hono";
import { usersTable } from "../../db/schema/user.schema";
import type { IUser, INewUser } from "../../db/schema/user.schema";
import { STATUS_CODES } from "../../constants";
import { db } from "../../db";
import { and, eq, or } from "drizzle-orm";

export const registerUser = async (c: Context) => {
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
    .select()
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
      data: user
    },
    STATUS_CODES.CREATED,
  );
};
