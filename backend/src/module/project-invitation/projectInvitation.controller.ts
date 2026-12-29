import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  createProjectInvitationSchema,
  invitationIdParamSchema,
  invitationProjectParamSchema,
  parseValidatedBody,
  parseValidatedParams,
} from "./projectInvitation.validation";
import {
  acceptProjectInvitationService,
  createProjectInvitationService,
  getMyPendingInvitationsService,
  rejectProjectInvitationService,
} from "./projectInvitation.service";

export const createProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, invitationProjectParamSchema);
  const { userId: targetUserId } = await parseValidatedBody(
    c,
    createProjectInvitationSchema,
  );
  const invitation = await createProjectInvitationService(
    projectId,
    user.id,
    targetUserId,
  );

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, "Project invitation sent successfully", invitation),
    STATUS_CODES.CREATED,
  );
};

export const acceptProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { invitationId } = parseValidatedParams(c, invitationIdParamSchema);
  const result = await acceptProjectInvitationService(invitationId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project invitation accepted successfully", result),
    STATUS_CODES.OK,
  );
};

export const rejectProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { invitationId } = parseValidatedParams(c, invitationIdParamSchema);
  const invitation = await rejectProjectInvitationService(invitationId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project invitation rejected successfully", invitation),
    STATUS_CODES.OK,
  );
};

export const getMyPendingInvitations = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const invitations = await getMyPendingInvitationsService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Pending invitations fetched successfully", invitations),
    STATUS_CODES.OK,
  );
};
