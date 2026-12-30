import { z } from "zod";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

const commentContentSchema = z
  .string({ error: "Comment content is required" })
  .trim()
  .min(1, "Comment content cannot be empty")
  .max(5000, "Comment must be at most 5000 characters");

export const taskCommentParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
  taskId: z.uuid("Invalid task ID"),
  commentId: z.uuid("Invalid comment ID"),
});

export const createTaskCommentSchema = z.object({
  content: commentContentSchema,
});

export const updateTaskCommentSchema = z.object({
  content: commentContentSchema,
});

export type TaskCommentParamInput = z.infer<typeof taskCommentParamSchema>;
export type CreateTaskCommentInput = z.infer<typeof createTaskCommentSchema>;
export type UpdateTaskCommentInput = z.infer<typeof updateTaskCommentSchema>;
