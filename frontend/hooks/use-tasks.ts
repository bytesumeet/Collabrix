"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import {
  projectDetailsQueryKey,
  projectTasksQueryKey,
} from "@/hooks/use-projects";
import type {
  CreateTaskFormInput,
  UpdateTaskFormInput,
} from "@/schemas/task.schema";
import { taskService } from "@/services/task.service";
import type { ProjectTaskItem, TaskStatus } from "@/types/dashboard";

export const projectTaskDetailQueryKey = (projectId: string, taskId: string) =>
  ["projects", projectId, "tasks", taskId] as const;

export function useProjectTaskDetail(
  projectId: string | null,
  taskId: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: projectTaskDetailQueryKey(projectId ?? "", taskId ?? ""),
    queryFn: async () => {
      const response = await taskService.getTaskById(projectId!, taskId!);
      return response.data;
    },
    enabled: Boolean(projectId) && Boolean(taskId) && enabled,
  });
}

export function useCreateTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaskFormInput) =>
      taskService.createTask(projectId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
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

export function useUpdateTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateTaskFormInput) =>
      taskService.updateTask(projectId, taskId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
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

export function useUpdateTaskStatus(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      taskId,
      status,
    }: {
      taskId: string;
      status: TaskStatus;
    }) => taskService.updateTaskStatus(projectId, taskId, status),

    onMutate: async ({ taskId, status }) => {
      const listKey = projectTasksQueryKey(projectId);
      await queryClient.cancelQueries({ queryKey: listKey });

      const previousTasks =
        queryClient.getQueryData<ProjectTaskItem[]>(listKey);

      if (previousTasks) {
        queryClient.setQueryData<ProjectTaskItem[]>(
          listKey,
          previousTasks.map((task) =>
            task.id === taskId ? { ...task, status } : task
          )
        );
      }

      return { previousTasks };
    },

    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(
          projectTasksQueryKey(projectId),
          context.previousTasks
        );
      }
    },

    onSettled: async (_data, _error, { taskId }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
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

export function useDeleteTask(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => taskService.deleteTask(projectId, taskId),
    onSuccess: async (_data, taskId) => {
      queryClient.removeQueries({
        queryKey: projectTaskDetailQueryKey(projectId, taskId),
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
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
