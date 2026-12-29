import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  createTaskSchema,
  parseValidatedBody,
  parseValidatedParams,
  taskIdParamSchema,
  taskProjectParamSchema,
  updateTaskSchema,
} from "./task.validation";
import {
  createTaskService,
  deleteTaskService,
  getMyAssignedTasksService,
  getProjectTasksService,
  getTaskByIdService,
  updateTaskService,
} from "./task.service";

export const createTask = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, taskProjectParamSchema);
  const payload = await parseValidatedBody(c, createTaskSchema);
  const task = await createTaskService({
    projectId,
    requesterId: user.id,
    ...payload,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, "Task created successfully", task),
    STATUS_CODES.CREATED,
  );
};

export const getProjectTasks = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, taskProjectParamSchema);
  const tasks = await getProjectTasksService(projectId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project tasks fetched successfully", tasks),
    STATUS_CODES.OK,
  );
};

export const getTaskById = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const task = await getTaskByIdService(taskId, user.id, projectId);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Task fetched successfully", task),
    STATUS_CODES.OK,
  );
};

export const updateTask = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const payload = await parseValidatedBody(c, updateTaskSchema);
  const updatedTask = await updateTaskService({
    taskId,
    projectId,
    requesterId: user.id,
    ...payload,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Task updated successfully", updatedTask),
    STATUS_CODES.OK,
  );
};

export const deleteTask = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const deletedTask = await deleteTaskService(taskId, user.id, projectId);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Task deleted successfully", deletedTask),
    STATUS_CODES.OK,
  );
};

export const getMyAssignedTasks = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const tasks = await getMyAssignedTasksService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Assigned tasks fetched successfully", tasks),
    STATUS_CODES.OK,
  );
};
