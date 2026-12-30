import { z } from "zod";

export const createTaskFormSchema = z.object({
  title: z
    .string({ error: "Task title is required" })
    .trim()
    .min(1, "Task title is required")
    .max(150, "Task title must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be at most 5000 characters")
    .optional(),
  priority: z.enum(["low", "medium", "high"], {
    error: "Invalid task priority",
  }),
  assignedTo: z
    .union([z.string().uuid("Invalid assignee"), z.literal("")])
    .optional(),
  dueDate: z.string().optional(),
});

export const updateTaskFormSchema = z.object({
  title: z
    .string({ error: "Task title is required" })
    .trim()
    .min(1, "Task title is required")
    .max(150, "Task title must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be at most 5000 characters")
    .optional(),
  status: z.enum(["todo", "in_progress", "completed"], {
    error: "Invalid task status",
  }),
  priority: z.enum(["low", "medium", "high"], {
    error: "Invalid task priority",
  }),
  assignedTo: z
    .union([z.string().uuid("Invalid assignee"), z.literal("")])
    .optional(),
  dueDate: z.string().optional(),
});

export type CreateTaskFormInput = z.infer<typeof createTaskFormSchema>;
export type UpdateTaskFormInput = z.infer<typeof updateTaskFormSchema>;
