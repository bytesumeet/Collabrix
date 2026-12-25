import { Hono } from "hono";
import { currentUser, loginUser, registerUser } from "./user.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

export const userRouter = new Hono();

userRouter.post("/sign-up", registerUser);
userRouter.post("/sign-in", loginUser);
userRouter.get("/me", authMiddleware, currentUser);
