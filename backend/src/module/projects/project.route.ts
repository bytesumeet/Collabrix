import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  createProject,
  deleteProject,
  getProjectActivity,
  getProjectById,
  getProjectInsights,
  getUserProjects,
  updateProject,
} from "./project.controller";

export const projectRouter = new Hono();

projectRouter.use("*", authMiddleware);

projectRouter.get("/", getUserProjects);
projectRouter.post("/", createProject);
projectRouter.get("/:projectId", getProjectById);
projectRouter.get("/:projectId/activity", getProjectActivity);
projectRouter.get("/:projectId/insights", getProjectInsights);
projectRouter.patch("/:projectId", updateProject);
projectRouter.delete("/:projectId", deleteProject);
