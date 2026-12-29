import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  getDashboardService,
  getMyRecentTasksService,
  getRecentProjectsService,
} from "./dashboard.service";

export const getDashboardOverview = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const dashboard = await getDashboardService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Dashboard overview fetched successfully", dashboard),
    STATUS_CODES.OK,
  );
};

export const getRecentProjects = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const projects = await getRecentProjectsService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Recent projects fetched successfully", projects),
    STATUS_CODES.OK,
  );
};

export const getMyRecentTasks = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const tasks = await getMyRecentTasksService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Recent tasks fetched successfully", tasks),
    STATUS_CODES.OK,
  );
};
