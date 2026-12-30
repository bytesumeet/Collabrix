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

export const taskCommentFormSchema = z.object({
  content: z
    .string({ error: "Comment content is required" })
    .trim()
    .min(1, "Comment content cannot be empty")
    .max(5000, "Comment must be at most 5000 characters"),
});

export const taskSubmissionFormSchema = z.object({
  description: z
    .string({ error: "Submission description is required" })
    .trim()
    .min(1, "Submission description cannot be empty")
    .max(10000, "Submission description must be at most 10000 characters"),
});

export const approveSubmissionFormSchema = z.object({
  feedback: z
    .string()
    .trim()
    .max(2000, "Review feedback must be at most 2000 characters")
    .optional(),
});

export const requestChangesSubmissionFormSchema = z.object({
  feedback: z
    .string({ error: "Review feedback is required" })
    .trim()
    .min(1, "Review feedback is required when requesting changes")
    .max(2000, "Review feedback must be at most 2000 characters"),
});

export type CreateTaskFormInput = z.infer<typeof createTaskFormSchema>;
export type UpdateTaskFormInput = z.infer<typeof updateTaskFormSchema>;
export type TaskCommentFormInput = z.infer<typeof taskCommentFormSchema>;
export type TaskSubmissionFormInput = z.infer<typeof taskSubmissionFormSchema>;
export type ApproveSubmissionFormInput = z.infer<
  typeof approveSubmissionFormSchema
>;
export type RequestChangesSubmissionFormInput = z.infer<
  typeof requestChangesSubmissionFormSchema
>;
