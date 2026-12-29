import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  addProjectMemberSchema,
  parseValidatedBody,
  parseValidatedParams,
  projectMemberProjectParamSchema,
} from "./projectMember.validation";
import { addProjectMemberService } from "./projectMember.service";

export const addProjectMember = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectMemberProjectParamSchema);
  const { userId: targetUserId } = await parseValidatedBody(c, addProjectMemberSchema);
  const member = await addProjectMemberService(projectId, user.id, targetUserId);

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, "Project member added successfully", member),
    STATUS_CODES.CREATED,
  );
};
