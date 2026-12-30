import { z } from "zod";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

const submissionDescriptionSchema = z
  .string({ error: "Submission description is required" })
  .trim()
  .min(1, "Submission description cannot be empty")
  .max(10000, "Submission description must be at most 10000 characters");

const reviewFeedbackRequiredSchema = z
  .string({ error: "Review feedback is required" })
  .trim()
  .min(1, "Review feedback cannot be empty")
  .max(2000, "Review feedback must be at most 2000 characters");

const reviewFeedbackOptionalSchema = z
  .string()
  .trim()
  .max(2000, "Review feedback must be at most 2000 characters")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const taskSubmissionParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
  taskId: z.uuid("Invalid task ID"),
  submissionId: z.uuid("Invalid submission ID"),
});

export const createTaskSubmissionSchema = z.object({
  description: submissionDescriptionSchema,
});

export const resubmitTaskSubmissionSchema = z.object({
  description: submissionDescriptionSchema,
});

export const approveTaskSubmissionSchema = z.object({
  feedback: reviewFeedbackOptionalSchema,
});

export const requestChangesTaskSubmissionSchema = z.object({
  feedback: reviewFeedbackRequiredSchema,
});

export type TaskSubmissionParamInput = z.infer<typeof taskSubmissionParamSchema>;
export type CreateTaskSubmissionInput = z.infer<typeof createTaskSubmissionSchema>;
export type ResubmitTaskSubmissionInput = z.infer<typeof resubmitTaskSubmissionSchema>;
export type ApproveTaskSubmissionInput = z.infer<typeof approveTaskSubmissionSchema>;
export type RequestChangesTaskSubmissionInput = z.infer<
  typeof requestChangesTaskSubmissionSchema
>;
