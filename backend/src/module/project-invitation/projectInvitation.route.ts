import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  acceptProjectInvitation,
  createProjectInvitation,
  rejectProjectInvitation,
} from "./projectInvitation.controller";

export const projectInvitationRouter = new Hono();

projectInvitationRouter.use("*", authMiddleware);

projectInvitationRouter.post("/projects/:projectId/invitations", createProjectInvitation);
projectInvitationRouter.post("/project-invitations/:invitationId/accept", acceptProjectInvitation);
projectInvitationRouter.post("/project-invitations/:invitationId/reject", rejectProjectInvitation);
