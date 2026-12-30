import { z } from "zod";
import { PROJECT_STATUS_VALUES } from "../../constants";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

const projectTitleSchema = z
  .string({ error: "Project title is required" })
  .trim()
  .min(1, "Project title is required")
  .max(150, "Project title must be at most 150 characters");

const projectDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "Description must be at most 5000 characters");

const projectStatusSchema = z.enum(PROJECT_STATUS_VALUES, {
  error: "Invalid project status",
});

const projectDueDateSchema = z.iso.date("Invalid due date (expected YYYY-MM-DD)");

export const createProjectSchema = z.object({
  title: projectTitleSchema,
  description: projectDescriptionSchema.optional(),
  status: projectStatusSchema.optional(),
  dueDate: projectDueDateSchema.optional(),
});

export const updateProjectSchema = z
  .object({
    title: projectTitleSchema.optional(),
    description: projectDescriptionSchema.nullable().optional(),
    status: projectStatusSchema.optional(),
    dueDate: projectDueDateSchema.nullable().optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
      message: "At least one field must be provided",
    },
  );

export const projectIdParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const projectInsightsQuerySchema = z.object({
  range: z.enum(["7d", "30d", "all"]).default("all"),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectIdParamInput = z.infer<typeof projectIdParamSchema>;
export type ProjectInsightsQueryInput = z.infer<typeof projectInsightsQuerySchema>;
