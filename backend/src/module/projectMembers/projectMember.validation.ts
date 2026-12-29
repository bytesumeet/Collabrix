import { z } from "zod";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

export const projectMemberProjectParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const addProjectMemberSchema = z.object({
  userId: z.uuid("Invalid user ID"),
});

export type ProjectMemberProjectParamInput = z.infer<typeof projectMemberProjectParamSchema>;
export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;
