import { Hono } from "hono";
import {
  changePassword,
  currentUser,
  forgotPassword,
  loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resendVerificationEmail,
  resetPassword,
  updateProfile,
  verifyEmail,
} from "./user.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { createRateLimiter } from "../../middleware/rateLimit.middleware";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

const signInLimiter = createRateLimiter({
  name: "sign-in",
  max: 10,
  windowMs: FIFTEEN_MINUTES_MS,
});
const signUpLimiter = createRateLimiter({
  name: "sign-up",
  max: 5,
  windowMs: FIFTEEN_MINUTES_MS,
});
const forgotPasswordLimiter = createRateLimiter({
  name: "forgot-password",
  max: 5,
  windowMs: FIFTEEN_MINUTES_MS,
});
const resendVerificationLimiter = createRateLimiter({
  name: "resend-verification",
  max: 5,
  windowMs: FIFTEEN_MINUTES_MS,
});
const refreshTokenLimiter = createRateLimiter({
  name: "refresh-token",
  max: 30,
  windowMs: FIFTEEN_MINUTES_MS,
});

export const userRouter = new Hono();

userRouter.post("/sign-up", signUpLimiter, registerUser);
userRouter.post("/sign-in", signInLimiter, loginUser);
userRouter.post("/sign-out", authMiddleware, logoutUser);
userRouter.post("/refresh-token", refreshTokenLimiter, refreshAccessToken);
userRouter.get("/verify-email/:token", verifyEmail);
userRouter.post(
  "/resend-verification-email",
  resendVerificationLimiter,
  resendVerificationEmail,
);
userRouter.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
userRouter.post("/reset-password/:token", resetPassword);
// Protected routes
userRouter.post("/change-password", authMiddleware, changePassword);
userRouter.get("/me", authMiddleware, currentUser);
userRouter.patch("/me", authMiddleware, updateProfile);
