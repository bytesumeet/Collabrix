"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import type { CreateProjectFormInput } from "@/schemas/project.schema";
import { projectService } from "@/services/project.service";

export function useProjects(enabled = true) {
  return useQuery({
    queryKey: USER_PROJECTS_QUERY_KEY,
    queryFn: async () => {
      const response = await projectService.getUserProjects();
      return response.data;
    },
    enabled,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectFormInput) =>
      projectService.createProject(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: USER_PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
      ]);
    },
  });
}
