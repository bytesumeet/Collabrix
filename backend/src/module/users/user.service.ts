import { timingSafeEqual } from "node:crypto";
import { sign, verify } from "hono/jwt";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { usersTable } from "../../db/schema/user.schema";
import type { IUser, INewUser } from "../../db/schema/user.schema";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  EMAIL_VERIFICATION_TTL_MS,
  FORGOT_PASSWORD_TTL_MS,
  REFRESH_TOKEN_TTL_SECONDS,
  STATUS_CODES,
} from "../../constants";
import { db } from "../../db";
import { APP_URL, JWT_ACCESS_TOKEN_SECRET, JWT_REFRESH_TOKEN_SECRET } from "../../config/env";
import { ApiError } from "../../utils/apiError.util";
import sendEmail from "../../service/email.service";
import { realtimeHub } from "../realtime/realtime.hub";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginUserInput,
  RegisterUserInput,
  ResendVerificationEmailInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from "./user.validation";

function hashPassword(password: string) {
  return Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 19456,
    timeCost: 2,
  });
}

const SHA256_HEX_REGEX = /^[0-9a-f]{64}$/;

export function hashRefreshToken(token: string): string {
  return Bun.CryptoHasher.hash("sha256", token, "hex");
}

function safeTokenEqual(a: string | null | undefined, b: string): boolean {
  if (!a) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function matchesStoredRefreshToken(
  storedValue: string | null,
  incomingToken: string,
): boolean {
  if (!storedValue) return false;

  // Modern format: SHA-256 hex digest (64 lowercase hex characters)
  if (SHA256_HEX_REGEX.test(storedValue)) {
    return safeTokenEqual(storedValue, hashRefreshToken(incomingToken));
  }

  // Legacy migration path: plaintext JWT stored before hashing was introduced.
  // Verified with constant-time comparison and immediately replaced with its
  // SHA-256 digest on rotation.
  return safeTokenEqual(storedValue, incomingToken);
}

function generateTemporaryToken(ttlMs: number) {
  const unHashedToken = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");
  const hashedToken = Bun.CryptoHasher.hash("sha256", unHashedToken, "hex");
  const expiresAt = new Date(Date.now() + ttlMs);

  return { unHashedToken, hashedToken, expiresAt };
}

async function sendVerificationEmail(
  user: { username: string; email: string },
  unHashedToken: string,
) {
  await sendEmail({
    to: user.email,
    type: "VERIFY",
    variables: {
      USERNAME: user.username,
      VERIFICATION_URL: `${APP_URL}/api/v1/users/verify-email/${unHashedToken}`,
      EXPIRES_IN: "15 minutes",
    },
  });
}

async function generateAccessAndRefreshToken(
  user: {
    id: string;
    username: string;
    email: string;
    isEmailVerified: boolean;
    tokenVersion: number;
  },
): Promise<{ accessToken: string; refreshToken: string }> {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = await sign(
    {
      jti: crypto.randomUUID(),
      sub: user.id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      tokenVersion: user.tokenVersion,
      exp: now + ACCESS_TOKEN_TTL_SECONDS,
    },
    JWT_ACCESS_TOKEN_SECRET,
    "HS256",
  );
  const refreshToken = await sign(
    {
      jti: crypto.randomUUID(),
      sub: user.id,
      tokenVersion: user.tokenVersion,
      exp: now + REFRESH_TOKEN_TTL_SECONDS,
    },
    JWT_REFRESH_TOKEN_SECRET,
    "HS256",
  );

  return { accessToken, refreshToken };
}

export async function registerUserService({ username, email, password }: RegisterUserInput) {
  const existingUsers = await db
    .select({
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, email)))
    .limit(2);

  if (existingUsers.some((user) => user.username === username)) {
    throw new ApiError(STATUS_CODES.CONFLICT, "User already exists with this username", {
      field: "username",
      reason: "Username is already taken",
    });
  }

  if (existingUsers.some((user) => user.email === email)) {
    throw new ApiError(STATUS_CODES.CONFLICT, "User already exists with this email", {
      field: "email",
      reason: "Email is already registered",
    });
  }

  const hashedPassword = await hashPassword(password);

  const {
    unHashedToken,
    hashedToken,
    expiresAt: emailVerificationTokenExpiry,
  } = generateTemporaryToken(EMAIL_VERIFICATION_TTL_MS);

  const newUser: INewUser = {
    username,
    email,
    password: hashedPassword,
    emailVerificationToken: hashedToken,
    emailVerificationTokenExpiry,
  };

  const [user] = await db.insert(usersTable).values(newUser).returning({
    id: usersTable.id,
    username: usersTable.username,
    email: usersTable.email,
    isEmailVerified: usersTable.isEmailVerified,
  });

  let emailSent = false;
  try {
    await sendVerificationEmail(user, unHashedToken);
    emailSent = true;
  } catch (error) {
    console.error("Failed to send verification email during sign-up:", error);
  }

  return {
    ...user,
    emailSent,
  };
}

export async function loginUserService({ email, password }: LoginUserInput) {
  const users: IUser[] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (users.length === 0) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Invalid credentials");
  }

  const user = users[0];
  const passwordValid = await Bun.password.verify(password, user.password);
  if (!passwordValid) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Invalid credentials");
  }

  if (!user.isEmailVerified) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "Please verify your email before logging in");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user);
  await db
    .update(usersTable)
    .set({ refreshToken: hashRefreshToken(refreshToken) })
    .where(eq(usersTable.id, user.id));

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    },
    accessToken,
    refreshToken,
  };
}

export async function logoutUserService(userId: string) {
  await db
    .update(usersTable)
    .set({
      refreshToken: null,
      tokenVersion: sql`${usersTable.tokenVersion} + 1`,
    })
    .where(eq(usersTable.id, userId));
  realtimeHub.disconnectUser(userId);
}

export async function refreshAccessTokenService(incomingRefreshToken: string) {
  let decodedTokenInfo: Record<string, unknown>;
  try {
    decodedTokenInfo = await verify(incomingRefreshToken, JWT_REFRESH_TOKEN_SECRET, "HS256");
  } catch {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  if (
    typeof decodedTokenInfo.exp !== "number" ||
    decodedTokenInfo.exp <= Math.floor(Date.now() / 1000)
  ) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  const userId = decodedTokenInfo.sub;
  if (typeof userId !== "string") {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

  if (!user || !matchesStoredRefreshToken(user.refreshToken, incomingRefreshToken)) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  const tokenVersion = decodedTokenInfo.tokenVersion;
  if (typeof tokenVersion !== "number" || tokenVersion !== user.tokenVersion) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  const storedTokenForCas = user.refreshToken!;
  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user);
  const [rotated] = await db
    .update(usersTable)
    .set({ refreshToken: hashRefreshToken(refreshToken) })
    .where(
      and(
        eq(usersTable.id, user.id),
        eq(usersTable.refreshToken, storedTokenForCas),
      ),
    )
    .returning({ id: usersTable.id });

  if (!rotated) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  return { accessToken, refreshToken };
}

export async function verifyEmailService(token: string) {
  const hashedToken = Bun.CryptoHasher.hash("sha256", token, "hex");

  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
      emailVerificationTokenExpiry: usersTable.emailVerificationTokenExpiry,
    })
    .from(usersTable)
    .where(eq(usersTable.emailVerificationToken, hashedToken))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invalid or expired verification token");
  }

  if (
    !user.emailVerificationTokenExpiry ||
    user.emailVerificationTokenExpiry.getTime() <= Date.now()
  ) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Verification token has expired");
  }

  const [updatedUser] = await db
    .update(usersTable)
    .set({
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationTokenExpiry: null,
    })
    .where(eq(usersTable.id, user.id))
    .returning({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
    });

  return updatedUser;
}

export async function resendVerificationEmailService({ email }: ResendVerificationEmailInput) {
  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
      tokenVersion: usersTable.tokenVersion,
    })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User with this email does not exist");
  }

  if (user.isEmailVerified) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Email is already verified");
  }

  const {
    unHashedToken,
    hashedToken,
    expiresAt: emailVerificationTokenExpiry,
  } = generateTemporaryToken(EMAIL_VERIFICATION_TTL_MS);

  await db
    .update(usersTable)
    .set({
      emailVerificationToken: hashedToken,
      emailVerificationTokenExpiry,
    })
    .where(eq(usersTable.id, user.id));

  await sendVerificationEmail(user, unHashedToken);
}

export async function forgotPasswordService({ email }: ForgotPasswordInput) {
  const [user] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User with this email does not exist");
  }

  const {
    unHashedToken,
    hashedToken,
    expiresAt: forgotPasswordTokenExpiry,
  } = generateTemporaryToken(FORGOT_PASSWORD_TTL_MS);

  await db
    .update(usersTable)
    .set({
      forgotPasswordToken: hashedToken,
      forgotPasswordTokenExpiry,
    })
    .where(eq(usersTable.id, user.id));

  await sendEmail({
    to: user.email,
    type: "RESET_PASSWORD",
    variables: {
      USERNAME: user.username,
      RESET_URL: `${APP_URL}/api/v1/users/reset-password/${unHashedToken}`,
      EXPIRES_IN: "15 minutes",
    },
  });
}

export async function resetPasswordService(token: string, { password }: ResetPasswordInput) {
  const hashedToken = Bun.CryptoHasher.hash("sha256", token, "hex");

  const [user] = await db
    .select({
      id: usersTable.id,
      forgotPasswordTokenExpiry: usersTable.forgotPasswordTokenExpiry,
    })
    .from(usersTable)
    .where(eq(usersTable.forgotPasswordToken, hashedToken))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invalid or expired reset token");
  }

  if (!user.forgotPasswordTokenExpiry || user.forgotPasswordTokenExpiry.getTime() <= Date.now()) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Reset token has expired");
  }

  const hashedPassword = await hashPassword(password);

  await db
    .update(usersTable)
    .set({
      password: hashedPassword,
      forgotPasswordToken: null,
      forgotPasswordTokenExpiry: null,
      refreshToken: null,
      tokenVersion: sql`${usersTable.tokenVersion} + 1`,
    })
    .where(eq(usersTable.id, user.id));

  realtimeHub.disconnectUser(user.id);
}

export async function changePasswordService(
  userId: string,
  { previousPassword, newPassword }: ChangePasswordInput,
) {
  const [user] = await db
    .select({
      id: usersTable.id,
      password: usersTable.password,
    })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User not found");
  }

  const passwordValid = await Bun.password.verify(previousPassword, user.password);
  if (!passwordValid) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Previous password is incorrect");
  }

  const hashedPassword = await hashPassword(newPassword);

  await db
    .update(usersTable)
    .set({
      password: hashedPassword,
      refreshToken: null,
      tokenVersion: sql`${usersTable.tokenVersion} + 1`,
    })
    .where(eq(usersTable.id, user.id));

  realtimeHub.disconnectUser(user.id);
}

export async function updateUserProfileService(
  userId: string,
  { username }: UpdateProfileInput,
) {
  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(and(eq(usersTable.username, username), ne(usersTable.id, userId)))
    .limit(1);

  if (existing) {
    throw new ApiError(STATUS_CODES.CONFLICT, "Username is already taken");
  }

  const [updated] = await db
    .update(usersTable)
    .set({
      username,
      updatedAt: new Date(),
    })
    .where(eq(usersTable.id, userId))
    .returning({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      isEmailVerified: usersTable.isEmailVerified,
      createdAt: usersTable.createdAt,
      updatedAt: usersTable.updatedAt,
    });

  if (!updated) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User not found");
  }

  return updated;
}
