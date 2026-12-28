import type { Context } from "hono";
import { setCookie, deleteCookie, getCookie } from "hono/cookie";
import { STATUS_CODES } from "../../constants";
import { NODE_ENV } from "../../config/env";
import type { AppEnv } from "../../types/hono";
import { ApiError } from "../../utils/apiError.util";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginUserSchema,
  parseValidatedBody,
  parseValidatedParams,
  registerUserSchema,
  resendVerificationEmailSchema,
  resetPasswordParamSchema,
  resetPasswordSchema,
  verifyEmailParamSchema,
} from "./user.validation";
import {
  changePasswordService,
  forgotPasswordService,
  loginUserService,
  logoutUserService,
  refreshAccessTokenService,
  registerUserService,
  resendVerificationEmailService,
  resetPasswordService,
  verifyEmailService,
} from "./user.service";

const IS_PRODUCTION = NODE_ENV === "production";
const ACCESS_TOKEN_MAX_AGE = 60 * 60;
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 90;

function setAuthCookies(c: Context, accessToken: string, refreshToken: string) {
  setCookie(c, "accessToken", accessToken, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "Lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  setCookie(c, "refreshToken", refreshToken, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "Lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

function clearAuthCookies(c: Context) {
  deleteCookie(c, "accessToken", { path: "/" });
  deleteCookie(c, "refreshToken", { path: "/" });
}

export const registerUser = async (c: Context) => {
  const payload = await parseValidatedBody(c, registerUserSchema);
  const user = await registerUserService(payload);

  return c.json(
    new ApiResponse(
      STATUS_CODES.CREATED,
      "User created successfully. Please verify your email.",
      user,
    ),
    STATUS_CODES.CREATED,
  );
};

export const loginUser = async (c: Context) => {
  const payload = await parseValidatedBody(c, loginUserSchema);
  const { user, accessToken, refreshToken } = await loginUserService(payload);

  setAuthCookies(c, accessToken, refreshToken);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Login successful", user),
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
  await logoutUserService(user.id);
  clearAuthCookies(c);

  return c.json(new ApiResponse(STATUS_CODES.OK, "Logout successful"), STATUS_CODES.OK);
};

export const refreshAccessToken = async (c: Context) => {
  const incomingRefreshToken = getCookie(c, "refreshToken");
  if (!incomingRefreshToken) {
    throw new ApiError(STATUS_CODES.UNAUTHORIZED, "Unauthorized");
  }

  const { accessToken, refreshToken } = await refreshAccessTokenService(incomingRefreshToken);
  setAuthCookies(c, accessToken, refreshToken);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Token has been refreshed successfully"),
    STATUS_CODES.OK,
  );
};

export const verifyEmail = async (c: Context) => {
  const { token } = parseValidatedParams(c, verifyEmailParamSchema);
  const user = await verifyEmailService(token);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Email verified successfully", user),
    STATUS_CODES.OK,
  );
};

export const resendVerificationEmail = async (c: Context) => {
  const payload = await parseValidatedBody(c, resendVerificationEmailSchema);
  await resendVerificationEmailService(payload);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Verification email sent successfully"),
    STATUS_CODES.OK,
  );
};

export const forgotPassword = async (c: Context) => {
  const payload = await parseValidatedBody(c, forgotPasswordSchema);
  await forgotPasswordService(payload);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Password reset email sent successfully"),
    STATUS_CODES.OK,
  );
};

export const resetPassword = async (c: Context) => {
  const { token } = parseValidatedParams(c, resetPasswordParamSchema);
  const payload = await parseValidatedBody(c, resetPasswordSchema);
  await resetPasswordService(token, payload);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Password reset successfully"),
    STATUS_CODES.OK,
  );
};

export const changePassword = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const payload = await parseValidatedBody(c, changePasswordSchema);
  await changePasswordService(user.id, payload);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Password changed successfully"),
    STATUS_CODES.OK,
  );
};
