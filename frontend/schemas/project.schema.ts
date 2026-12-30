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
});

export type CreateProjectFormInput = z.infer<typeof createProjectSchema>;
