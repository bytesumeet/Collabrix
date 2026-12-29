import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  acceptProjectInvitation,
  createProjectInvitation,
  getMyPendingInvitations,
  rejectProjectInvitation,
} from "./projectInvitation.controller";

export const projectInvitationRouter = new Hono();

projectInvitationRouter.get("/project-invitations/me", authMiddleware, getMyPendingInvitations);
projectInvitationRouter.post(
  "/projects/:projectId/invitations",
  authMiddleware,
  createProjectInvitation,
);
projectInvitationRouter.post(
  "/project-invitations/:invitationId/accept",
  authMiddleware,
  acceptProjectInvitation,
);
projectInvitationRouter.post(
  "/project-invitations/:invitationId/reject",
  authMiddleware,
  rejectProjectInvitation,
);
