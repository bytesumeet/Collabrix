import { apiRequest } from "@/lib/api-client";
import { projectService } from "@/services/project.service";
import type {
  ActivityFeedItem,
  DashboardOverviewResponse,
} from "@/types/dashboard";

export const dashboardService = {
  getOverview: () =>
    apiRequest<DashboardOverviewResponse>("/api/v1/dashboard", {
      method: "GET",
    }),

  getRecentActivity: () =>
    apiRequest<ActivityFeedItem[]>("/api/v1/dashboard/recent-activity", {
      method: "GET",
    }),

  getUserProjects: () => projectService.getUserProjects(),
};
