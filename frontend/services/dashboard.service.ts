import { apiRequest } from "@/lib/api-client";
import { projectService } from "@/services/project.service";
import type { DashboardOverviewResponse } from "@/types/dashboard";

export const dashboardService = {
  getOverview: () =>
    apiRequest<DashboardOverviewResponse>("/api/v1/dashboard", {
      method: "GET",
    }),

  getUserProjects: () => projectService.getUserProjects(),
};
