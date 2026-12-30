import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  getDashboardOverview,
  getMyRecentTasks,
  getRecentActivity,
  getRecentProjects,
} from "./dashboard.controller";

export const dashboardRouter = new Hono();

dashboardRouter.use("*", authMiddleware);

dashboardRouter.get("/", getDashboardOverview);
dashboardRouter.get("/recent-projects", getRecentProjects);
dashboardRouter.get("/recent-tasks", getMyRecentTasks);
dashboardRouter.get("/recent-activity", getRecentActivity);
