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
  projectInvitationParamSchema,
} from "./projectInvitation.validation";
import {
  acceptProjectInvitationService,
  createProjectInvitationService,
  getMyPendingInvitationsService,
  getProjectInvitationByIdService,
  getProjectInvitationsService,
  rejectProjectInvitationService,
  resendProjectInvitationService,
  revokeProjectInvitationService,
} from "./projectInvitation.service";

export const createProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, invitationProjectParamSchema);
  const { email, role } = await parseValidatedBody(
    c,
    createProjectInvitationSchema,
  );
  const invitation = await createProjectInvitationService(
    projectId,
    user.id,
    email,
    role,
  );

  const message = invitation.emailSent
    ? "Project invitation sent successfully"
    : "Invitation created, but email sending failed. Please retry.";

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, message, invitation),
    STATUS_CODES.CREATED,
  );
};

export const getProjectInvitations = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, invitationProjectParamSchema);
  const invitations = await getProjectInvitationsService(projectId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project invitations fetched successfully", invitations),
    STATUS_CODES.OK,
  );
};

export const resendProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, invitationId } = parseValidatedParams(
    c,
    projectInvitationParamSchema,
  );
  const invitation = await resendProjectInvitationService(
    projectId,
    invitationId,
    user.id,
  );

  const message = invitation.emailSent
    ? "Project invitation resent successfully"
    : "Invitation remains pending, but email sending failed. Please retry.";

  return c.json(
    new ApiResponse(STATUS_CODES.OK, message, invitation),
    STATUS_CODES.OK,
  );
};

export const revokeProjectInvitation = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, invitationId } = parseValidatedParams(
    c,
    projectInvitationParamSchema,
  );
  const invitation = await revokeProjectInvitationService(
    projectId,
    invitationId,
    user.id,
  );

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project invitation revoked successfully", invitation),
    STATUS_CODES.OK,
  );
};

export const getProjectInvitationById = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { invitationId } = parseValidatedParams(c, invitationIdParamSchema);
  const invitation = await getProjectInvitationByIdService(invitationId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project invitation fetched successfully", invitation),
    STATUS_CODES.OK,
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
  const statusParam = c.req.query("status");
  const statusFilter =
    statusParam === "pending" ||
    statusParam === "accepted" ||
    statusParam === "rejected" ||
    statusParam === "all"
      ? statusParam
      : "pending";
  const invitations = await getMyPendingInvitationsService(
    user.id,
    statusFilter,
  );

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Invitations fetched successfully", invitations),
    STATUS_CODES.OK,
  );
};
