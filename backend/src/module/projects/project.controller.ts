import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  createProjectSchema,
  parseValidatedBody,
  parseValidatedParams,
  projectIdParamSchema,
  projectInsightsQuerySchema,
  updateProjectSchema,
} from "./project.validation";
import { getProjectInsightsService } from "./projectInsights.service";
import {
  createProjectService,
  deleteProjectService,
  getProjectActivityService,
  getProjectByIdService,
  getUserProjectsService,
  updateProjectService,
} from "./project.service";

export const createProject = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const payload = await parseValidatedBody(c, createProjectSchema);
  const project = await createProjectService(user.id, payload);

  return c.json(
    new ApiResponse(STATUS_CODES.CREATED, "Project created successfully", project),
    STATUS_CODES.CREATED,
  );
};

export const getUserProjects = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const projects = await getUserProjectsService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Projects fetched successfully", projects),
    STATUS_CODES.OK,
  );
};

export const getProjectById = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectIdParamSchema);
  const project = await getProjectByIdService(projectId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project fetched successfully", project),
    STATUS_CODES.OK,
  );
};

export const updateProject = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectIdParamSchema);
  const payload = await parseValidatedBody(c, updateProjectSchema);
  const project = await updateProjectService(projectId, user.id, payload);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project updated successfully", project),
    STATUS_CODES.OK,
  );
};

export const deleteProject = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectIdParamSchema);
  const deletedProject = await deleteProjectService(projectId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Project deleted successfully", deletedProject),
    STATUS_CODES.OK,
  );
};

export const getProjectActivity = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectIdParamSchema);
  const activity = await getProjectActivityService(projectId, user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Project activity fetched successfully",
      activity,
    ),
    STATUS_CODES.OK,
  );
};

export const getProjectInsights = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId } = parseValidatedParams(c, projectIdParamSchema);
  const parsedQuery = projectInsightsQuerySchema.safeParse({
    range: c.req.query("range"),
  });
  const range = parsedQuery.success ? parsedQuery.data.range : "all";
  const insights = await getProjectInsightsService(projectId, user.id, range);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Project insights fetched successfully",
      insights,
    ),
    STATUS_CODES.OK,
  );
};
