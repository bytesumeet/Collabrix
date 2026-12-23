import { Hono } from "hono";
import { registerUser } from "./user.controller";

export const userRouter = new Hono();

userRouter.post("/register", registerUser);
