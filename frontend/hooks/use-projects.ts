"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import type {
  CreateProjectFormInput,
  UpdateProjectFormInput,
} from "@/schemas/project.schema";
import { projectService } from "@/services/project.service";
import type { UpdatableProjectRole } from "@/types/dashboard";

export const projectDetailsQueryKey = (projectId: string) =>
  ["projects", projectId] as const;

export const projectTasksQueryKey = (projectId: string) =>
  ["projects", projectId, "tasks"] as const;

export const projectMembersQueryKey = (projectId: string) =>
  ["projects", projectId, "members"] as const;

export const projectActivityQueryKey = (projectId: string) =>
  ["projects", projectId, "activity"] as const;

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

export function useProjectDetails(projectId: string | null, enabled = true) {
  return useQuery({
    queryKey: projectDetailsQueryKey(projectId ?? ""),
    queryFn: async () => {
      const response = await projectService.getProjectById(projectId!);
      return response.data;
    },
    enabled: Boolean(projectId) && enabled,
  });
}

export function useProjectTasks(projectId: string | null, enabled = true) {
  return useQuery({
    queryKey: projectTasksQueryKey(projectId ?? ""),
    queryFn: async () => {
      const response = await projectService.getProjectTasks(projectId!);
      return response.data;
    },
    enabled: Boolean(projectId) && enabled,
  });
}

export function useProjectMembers(projectId: string | null, enabled = true) {
  return useQuery({
    queryKey: projectMembersQueryKey(projectId ?? ""),
    queryFn: async () => {
      const response = await projectService.getProjectMembers(projectId!);
      return response.data;
    },
    enabled: Boolean(projectId) && enabled,
  });
}

export function useProjectActivity(projectId: string | null, enabled = true) {
  return useQuery({
    queryKey: projectActivityQueryKey(projectId ?? ""),
    queryFn: async () => {
      const response = await projectService.getProjectActivity(projectId!);
      return response.data;
    },
    enabled: Boolean(projectId) && enabled,
  });
}

export function useUpdateProjectMemberRole(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      targetUserId,
      role,
    }: {
      targetUserId: string;
      role: UpdatableProjectRole;
    }) => projectService.updateProjectMemberRole(projectId, targetUserId, role),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectMembersQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
      ]);
    },
  });
}

export function useRemoveProjectMember(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (targetUserId: string) =>
      projectService.removeProjectMember(projectId, targetUserId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectMembersQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
      ]);
    },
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

export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProjectFormInput) =>
      projectService.updateProject(projectId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({ queryKey: USER_PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => projectService.deleteProject(projectId),
    onSuccess: async (_data, projectId) => {
      queryClient.removeQueries({
        queryKey: projectDetailsQueryKey(projectId),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: USER_PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
      ]);
    },
  });
}
