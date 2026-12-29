import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  getProjectMembers,
  removeProjectMember,
  updateProjectMemberRole,
} from "./projectMember.controller";

export const projectMemberRouter = new Hono();

projectMemberRouter.use("*", authMiddleware);

projectMemberRouter.get("/:projectId/members", getProjectMembers);
projectMemberRouter.patch("/:projectId/members/:targetUserId/role", updateProjectMemberRole);
projectMemberRouter.delete("/:projectId/members/:targetUserId", removeProjectMember);
