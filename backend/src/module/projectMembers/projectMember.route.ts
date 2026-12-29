import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { addProjectMember } from "./projectMember.controller";

export const projectMemberRouter = new Hono();

projectMemberRouter.use("*", authMiddleware);

projectMemberRouter.post("/:projectId/members", addProjectMember);
