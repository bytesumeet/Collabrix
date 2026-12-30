import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  createProject,
  deleteProject,
  getProjectActivity,
  getProjectById,
  getUserProjects,
  updateProject,
} from "./project.controller";

export const projectRouter = new Hono();

projectRouter.use("*", authMiddleware);

projectRouter.get("/", getUserProjects);
projectRouter.post("/", createProject);
projectRouter.get("/:projectId", getProjectById);
projectRouter.get("/:projectId/activity", getProjectActivity);
projectRouter.patch("/:projectId", updateProject);
projectRouter.delete("/:projectId", deleteProject);
