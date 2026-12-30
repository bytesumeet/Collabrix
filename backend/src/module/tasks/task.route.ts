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
import {
  createTaskComment,
  deleteTaskComment,
  getTaskActivity,
  getTaskComments,
  updateTaskComment,
} from "./taskCollaboration.controller";

export const taskRouter = new Hono();
export const myTasksRouter = new Hono();

taskRouter.use("*", authMiddleware);
myTasksRouter.use("*", authMiddleware);

taskRouter.get("/:projectId/tasks", getProjectTasks);
taskRouter.get("/:projectId/tasks/:taskId", getTaskById);
taskRouter.post("/:projectId/tasks", createTask);
taskRouter.patch("/:projectId/tasks/:taskId", updateTask);
taskRouter.delete("/:projectId/tasks/:taskId", deleteTask);

taskRouter.get("/:projectId/tasks/:taskId/comments", getTaskComments);
taskRouter.post("/:projectId/tasks/:taskId/comments", createTaskComment);
taskRouter.patch(
  "/:projectId/tasks/:taskId/comments/:commentId",
  updateTaskComment,
);
taskRouter.delete(
  "/:projectId/tasks/:taskId/comments/:commentId",
  deleteTaskComment,
);
taskRouter.get("/:projectId/tasks/:taskId/activity", getTaskActivity);

myTasksRouter.get("/me", getMyAssignedTasks);
