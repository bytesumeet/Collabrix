import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  createTask,
  deleteTask,
  getMyAssignedTasks,
  getProjectTasks,
  getTaskById,
  updateTask,
} from "./task.controller";

export const taskRouter = new Hono();
export const myTasksRouter = new Hono();

taskRouter.use("*", authMiddleware);
myTasksRouter.use("*", authMiddleware);

taskRouter.get("/:projectId/tasks", getProjectTasks);
taskRouter.get("/:projectId/tasks/:taskId", getTaskById);
taskRouter.post("/:projectId/tasks", createTask);
taskRouter.patch("/:projectId/tasks/:taskId", updateTask);
taskRouter.delete("/:projectId/tasks/:taskId", deleteTask);

myTasksRouter.get("/me", getMyAssignedTasks);
