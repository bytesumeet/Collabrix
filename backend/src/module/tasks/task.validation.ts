import { z } from "zod";
import { TASK_PRIORITY_VALUES, TASK_STATUS_VALUES } from "../../constants";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

const taskTitleSchema = z
  .string({ error: "Task title is required" })
  .trim()
  .min(1, "Task title is required")
  .max(150, "Task title must be at most 150 characters");

const taskDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "Description must be at most 5000 characters");

const taskPrioritySchema = z.enum(TASK_PRIORITY_VALUES, {
  error: "Invalid task priority",
});

const taskDueDateSchema = z.coerce.date({ error: "Invalid due date" });

export const taskProjectParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const taskIdParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
  taskId: z.uuid("Invalid task ID"),
});

export const createTaskSchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema.nullable().optional(),
  priority: taskPrioritySchema.optional(),
  assignedTo: z.uuid("Invalid assignee user ID").nullable().optional(),
  dueDate: taskDueDateSchema.nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: taskTitleSchema.optional(),
    description: taskDescriptionSchema.nullable().optional(),
    status: z
      .enum(TASK_STATUS_VALUES, { error: "Invalid task status" })
      .optional(),
    priority: taskPrioritySchema.optional(),
    assignedTo: z.uuid("Invalid assignee user ID").nullable().optional(),
    dueDate: taskDueDateSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export type TaskProjectParamInput = z.infer<typeof taskProjectParamSchema>;
export type TaskIdParamInput = z.infer<typeof taskIdParamSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
