import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AppEnv } from "../../types/hono";
import { getCalendarData } from "./calendar.controller";

export const calendarRouter = new Hono<AppEnv>();

calendarRouter.use("*", authMiddleware);
calendarRouter.get("/", getCalendarData);
