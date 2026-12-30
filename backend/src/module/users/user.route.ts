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

export const userRouter = new Hono();

userRouter.post("/sign-up", registerUser);
userRouter.post("/sign-in", loginUser);
userRouter.post("/sign-out", authMiddleware, logoutUser);
userRouter.post("/refresh-token", refreshAccessToken);
userRouter.get("/verify-email/:token", verifyEmail);
userRouter.post("/resend-verification-email", resendVerificationEmail);
userRouter.post("/forgot-password", forgotPassword);
userRouter.post("/reset-password/:token", resetPassword);
// Protected routes
userRouter.post("/change-password", authMiddleware, changePassword);
userRouter.get("/me", authMiddleware, currentUser);
userRouter.patch("/me", authMiddleware, updateProfile);
