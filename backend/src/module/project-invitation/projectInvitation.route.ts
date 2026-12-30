import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  acceptProjectInvitation,
  createProjectInvitation,
  getMyPendingInvitations,
  getProjectInvitationById,
  getProjectInvitations,
  rejectProjectInvitation,
  resendProjectInvitation,
  revokeProjectInvitation,
} from "./projectInvitation.controller";

export const projectInvitationRouter = new Hono();

projectInvitationRouter.use("*", authMiddleware);

projectInvitationRouter.get("/project-invitations/me", getMyPendingInvitations);
projectInvitationRouter.get("/project-invitations/:invitationId", getProjectInvitationById);
projectInvitationRouter.post(
  "/project-invitations/:invitationId/accept",
  acceptProjectInvitation,
);
projectInvitationRouter.post(
  "/project-invitations/:invitationId/reject",
  rejectProjectInvitation,
);

projectInvitationRouter.get(
  "/projects/:projectId/invitations",
  getProjectInvitations,
);
projectInvitationRouter.post(
  "/projects/:projectId/invitations",
  createProjectInvitation,
);
projectInvitationRouter.post(
  "/projects/:projectId/invitations/:invitationId/resend",
  resendProjectInvitation,
);
projectInvitationRouter.delete(
  "/projects/:projectId/invitations/:invitationId",
  revokeProjectInvitation,
);
