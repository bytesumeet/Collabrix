import { z } from "zod";
import { PROJECT_ROLE } from "../../constants";

export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

export const projectMemberProjectParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
});

export const projectMemberTargetParamSchema = z.object({
  projectId: z.uuid("Invalid project ID"),
  targetUserId: z.uuid("Invalid user ID"),
});

export const updateProjectMemberRoleParamSchema = projectMemberTargetParamSchema;

export const updateProjectMemberRoleSchema = z.object({
  role: z.enum([PROJECT_ROLE.ADMIN, PROJECT_ROLE.MEMBER], {
    error: "Role must be either project_admin or member",
  }),
});

export type ProjectMemberProjectParamInput = z.infer<
  typeof projectMemberProjectParamSchema
>;
export type ProjectMemberTargetParamInput = z.infer<
  typeof projectMemberTargetParamSchema
>;
export type UpdateProjectMemberRoleParamInput = ProjectMemberTargetParamInput;
export type UpdateProjectMemberRoleInput = z.infer<
  typeof updateProjectMemberRoleSchema
>;
