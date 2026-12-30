import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { searchWorkspace } from "./search.controller";

export const searchRouter = new Hono();

searchRouter.use("*", authMiddleware);

searchRouter.get("/", searchWorkspace);
