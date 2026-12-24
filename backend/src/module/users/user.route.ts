import { Hono } from "hono";
import { loginUser, registerUser } from "./user.controller";

export const userRouter = new Hono();

userRouter.post("/sign-up", registerUser);
userRouter.post("/sign-in", loginUser);
