import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  parseValidatedBody,
  parseValidatedParams,
  projectMemberProjectParamSchema,
  projectMemberTargetParamSchema,
  updateProjectMemberRoleParamSchema,
  updateProjectMemberRoleSchema,
} from "./projectMember.validation";
import {
  getProjectMembersService,
  removeProjectMemberService,
  updateProjectMemberRoleService,
} from "./projectMember.service";

export const updateProjectMemberRole = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, targetUserId } = parseValidatedParams(
    c,
    updateProjectMemberRoleParamSchema,
  );
  const { role } = await parseValidatedBody(c, updateProjectMemberRoleSchema);
  const updatedMember = await updateProjectMemberRoleService(
    projectId,
    user.id,
    targetUserId,
    role,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Project member role updated successfully",
      updatedMember,
    ),
    STATUS_CODES.OK,
  );
};

export const removeProjectMember = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, targetUserId } = parseValidatedParams(
    c,
    projectMemberTargetParamSchema,
  );
  const deletedMember = await removeProjectMemberService(
    projectId,
    user.id,
    targetUserId,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Project member removed successfully",
      deletedMember,
    ),
    STATUS_CODES.OK,
  );
};

export const getProjectMembers = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectMemberProjectParamSchema);
  const members = await getProjectMembersService(projectId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project members fetched successfully", members),
    STATUS_CODES.OK,
  );
};
