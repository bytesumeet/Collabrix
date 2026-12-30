"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboard.service";

export const DASHBOARD_OVERVIEW_QUERY_KEY = ["dashboard", "overview"] as const;
export const USER_PROJECTS_QUERY_KEY = ["projects", "list"] as const;

export function useDashboardOverview(enabled = true) {
  return useQuery({
    queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
    queryFn: async () => {
      const response = await dashboardService.getOverview();
      return response.data;
    },
    enabled,
  });
}

export function useUserProjects(enabled = true) {
  return useQuery({
    queryKey: USER_PROJECTS_QUERY_KEY,
    queryFn: async () => {
      const response = await dashboardService.getUserProjects();
      return response.data;
    },
    enabled,
  });
}
