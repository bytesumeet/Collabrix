import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import { taskIdParamSchema } from "../tasks/task.validation";
import {
  createTaskCommentSchema,
  parseValidatedBody,
  parseValidatedParams,
  taskCommentParamSchema,
  updateTaskCommentSchema,
} from "./taskCollaboration.validation";
import {
  createTaskCommentService,
  deleteTaskCommentService,
  getTaskActivityService,
  getTaskCommentsService,
  updateTaskCommentService,
} from "./taskCollaboration.service";

export const getTaskComments = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const comments = await getTaskCommentsService(projectId, taskId, user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Task comments fetched successfully",
      comments,
    ),
    STATUS_CODES.OK,
  );
};

export const createTaskComment = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const { content } = await parseValidatedBody(c, createTaskCommentSchema);
  const comment = await createTaskCommentService({
    projectId,
    taskId,
    authorId: user.id,
    content,
  });

  return c.json(
    new ApiResponse(
      STATUS_CODES.CREATED,
      "Comment created successfully",
      comment,
    ),
    STATUS_CODES.CREATED,
  );
};

export const updateTaskComment = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, commentId } = parseValidatedParams(
    c,
    taskCommentParamSchema,
  );
  const { content } = await parseValidatedBody(c, updateTaskCommentSchema);
  const comment = await updateTaskCommentService({
    projectId,
    taskId,
    commentId,
    requesterId: user.id,
    content,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Comment updated successfully", comment),
    STATUS_CODES.OK,
  );
};

export const deleteTaskComment = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, commentId } = parseValidatedParams(
    c,
    taskCommentParamSchema,
  );
  const deleted = await deleteTaskCommentService({
    projectId,
    taskId,
    commentId,
    requesterId: user.id,
  });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Comment deleted successfully", deleted),
    STATUS_CODES.OK,
  );
};

export const getTaskActivity = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const activity = await getTaskActivityService(projectId, taskId, user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Task activity fetched successfully",
      activity,
    ),
    STATUS_CODES.OK,
  );
};
