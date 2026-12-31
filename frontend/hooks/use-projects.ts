"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-auth";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import type {
  CreateProjectFormInput,
  UpdateProjectFormInput,
} from "@/schemas/project.schema";
import { projectService } from "@/services/project.service";
import type {
  InsightsRange,
  ProjectTaskItem,
  UpdatableProjectRole,
  UserProjectItem,
} from "@/types/dashboard";

export const projectDetailsQueryKey = (projectId: string) =>
  ["projects", projectId] as const;

export const projectTasksQueryKey = (projectId: string) =>
  ["projects", projectId, "tasks"] as const;

export const projectMembersQueryKey = (projectId: string) =>
  ["projects", projectId, "members"] as const;

export const projectActivityQueryKey = (projectId: string) =>
  ["projects", projectId, "activity"] as const;

export const projectInsightsQueryKey = (
  projectId: string,
  range: InsightsRange = "all"
) => ["projects", projectId, "insights", range] as const;

export const CALENDAR_QUERY_KEY = ["calendar"] as const;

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

export interface CalendarTaskEvent {
  kind: "task";
  id: string;
  projectId: string;
  projectTitle: string;
  title: string;
  status: ProjectTaskItem["status"];
  priority: ProjectTaskItem["priority"];
  assignedTo: string | null;
  assigneeUsername?: string;
  dueDate: string;
  dateKey: string;
}

export interface CalendarProjectDeadlineEvent {
  kind: "project";
  id: string;
  projectId: string;
  title: string;
  status: UserProjectItem["status"];
  dueDate: string;
  dateKey: string;
}

function extractDateKey(isoOrYmd: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(isoOrYmd.trim());
  if (match) return match[1];
  const parsed = new Date(isoOrYmd);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function useCalendarEvents(enabled = true) {
  const { data: currentUser } = useCurrentUser();
  const calendarQuery = useQuery({
    queryKey: CALENDAR_QUERY_KEY,
    queryFn: async () => {
      const response = await projectService.getCalendarData();
      return response.data;
    },
    enabled,
  });

  const projects = React.useMemo(
    () => calendarQuery.data?.projects ?? [],
    [calendarQuery.data?.projects]
  );

  const { tasks, projectDeadlines } = React.useMemo(() => {
    const taskEvents: CalendarTaskEvent[] = [];
    const deadlineEvents: CalendarProjectDeadlineEvent[] = [];

    for (const project of projects) {
      if (!project.dueDate) continue;
      const pKey = extractDateKey(project.dueDate);
      if (!pKey) continue;
      deadlineEvents.push({
        kind: "project",
        id: `project-${project.id}`,
        projectId: project.id,
        title: project.title,
        status: project.status,
        dueDate: project.dueDate,
        dateKey: pKey,
      });
    }

    for (const task of calendarQuery.data?.tasks ?? []) {
      const tKey = extractDateKey(task.dueDate);
      if (!tKey) continue;
      taskEvents.push({
        kind: "task",
        id: task.id,
        projectId: task.projectId,
        projectTitle: task.projectTitle,
        title: task.title,
        status: task.status,
        priority: task.priority,
        assignedTo: task.assignedTo,
        assigneeUsername: task.assigneeUsername ?? undefined,
        dueDate: task.dueDate,
        dateKey: tKey,
      });
    }

    return { tasks: taskEvents, projectDeadlines: deadlineEvents };
  }, [projects, calendarQuery.data?.tasks]);

  const refetchAll = React.useCallback(async () => {
    await calendarQuery.refetch();
  }, [calendarQuery]);

  return {
    projects,
    tasks,
    projectDeadlines,
    currentUserId: currentUser?.id,
    isPending: calendarQuery.isPending,
    isError: calendarQuery.isError,
    refetchAll,
  };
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

export function useProjectInsights(
  projectId: string | null,
  range: InsightsRange = "all",
  enabled = true
) {
  return useQuery({
    queryKey: projectInsightsQueryKey(projectId ?? "", range),
    queryFn: async () => {
      const response = await projectService.getProjectInsights(
        projectId!,
        range
      );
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
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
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
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: ["projects", projectId, "invitations"],
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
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
        queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY }),
      ]);
    },
  });
}

export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<UpdateProjectFormInput>) =>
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
        queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY }),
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
      queryClient.removeQueries({
        queryKey: projectTasksQueryKey(projectId),
      });
      queryClient.removeQueries({
        queryKey: projectMembersQueryKey(projectId),
      });
      queryClient.removeQueries({
        queryKey: projectActivityQueryKey(projectId),
      });
      queryClient.removeQueries({
        queryKey: ["projects", projectId, "invitations"],
      });
      queryClient.removeQueries({
        queryKey: ["projects", projectId, "insights"],
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: USER_PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
        queryClient.invalidateQueries({ queryKey: ["tasks", "me"] }),
        queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY }),
      ]);
    },
  });
}
