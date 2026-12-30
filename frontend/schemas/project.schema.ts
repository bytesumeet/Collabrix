import { z } from "zod";

export const createProjectSchema = z.object({
  title: z
    .string({ error: "Project name is required" })
    .trim()
    .min(1, "Project name is required")
    .max(150, "Project name must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be at most 5000 characters")
    .optional(),
  status: z
    .enum(["planning", "on_hold", "completed"], {
      error: "Invalid project status",
    })
    .optional(),
  dueDate: z
    .string()
    .refine(
      (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
      "Invalid due date"
    )
    .optional(),
});

export const updateProjectSchema = z.object({
  title: z
    .string({ error: "Project name is required" })
    .trim()
    .min(1, "Project name is required")
    .max(150, "Project name must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be at most 5000 characters")
    .optional(),
  status: z.enum(["planning", "on_hold", "completed"], {
    error: "Invalid project status",
  }),
  dueDate: z
    .string()
    .refine(
      (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
      "Invalid due date"
    )
    .optional(),
});

export type CreateProjectFormInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectFormInput = z.infer<typeof updateProjectSchema>;
