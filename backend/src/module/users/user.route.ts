import { Hono } from "hono";
import {
  currentUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resendVerificationEmail,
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
userRouter.get("/me", authMiddleware, currentUser);
