import { z } from "zod";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

export const invitationProjectParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const invitationIdParamSchema = z.object({
  invitationId: z.uuid("Invalid invitation ID"),
});

export const createProjectInvitationSchema = z.object({
  userId: z.uuid("Invalid user ID"),
});

export type InvitationProjectParamInput = z.infer<typeof invitationProjectParamSchema>;
export type InvitationIdParamInput = z.infer<typeof invitationIdParamSchema>;
export type CreateProjectInvitationInput = z.infer<typeof createProjectInvitationSchema>;
