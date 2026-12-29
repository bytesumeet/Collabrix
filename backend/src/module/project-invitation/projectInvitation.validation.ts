import { z } from "zod";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

export const invitationProjectParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const invitationIdParamSchema = z.object({
  invitationId: z.uuid("Invalid invitation ID"),
});

export const createProjectInvitationSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters")
    .pipe(z.email("Invalid email address")),
});

export type InvitationProjectParamInput = z.infer<typeof invitationProjectParamSchema>;
export type InvitationIdParamInput = z.infer<typeof invitationIdParamSchema>;
export type CreateProjectInvitationInput = z.infer<typeof createProjectInvitationSchema>;
