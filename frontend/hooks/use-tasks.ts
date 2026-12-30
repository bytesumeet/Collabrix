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

export const MY_TASKS_QUERY_KEY = ["tasks", "me"] as const;

export function useMyTasks(enabled = true) {
  return useQuery({
    queryKey: MY_TASKS_QUERY_KEY,
    queryFn: async () => {
      const response = await taskService.getMyAssignedTasks();
      return response.data;
    },
    enabled,
  });
}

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
          queryKey: MY_TASKS_QUERY_KEY,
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
          queryKey: MY_TASKS_QUERY_KEY,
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
      const detailKey = projectTaskDetailQueryKey(projectId, taskId);

      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: detailKey }),
        queryClient.cancelQueries({ queryKey: MY_TASKS_QUERY_KEY }),
      ]);

      const previousTasks =
        queryClient.getQueryData<ProjectTaskItem[]>(listKey);
      const previousTaskDetail =
        queryClient.getQueryData<ProjectTaskItem>(detailKey);
      const previousMyTasks =
        queryClient.getQueryData<ProjectTaskItem[]>(MY_TASKS_QUERY_KEY);

      if (previousTasks) {
        queryClient.setQueryData<ProjectTaskItem[]>(
          listKey,
          previousTasks.map((task) =>
            task.id === taskId ? { ...task, status } : task
          )
        );
      }

      if (previousTaskDetail) {
        queryClient.setQueryData<ProjectTaskItem>(detailKey, {
          ...previousTaskDetail,
          status,
        });
      }

      if (previousMyTasks) {
        queryClient.setQueryData<ProjectTaskItem[]>(
          MY_TASKS_QUERY_KEY,
          previousMyTasks.map((task) =>
            task.id === taskId ? { ...task, status } : task
          )
        );
      }

      return { previousTasks, previousTaskDetail, previousMyTasks };
    },

    onError: (_err, { taskId }, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(
          projectTasksQueryKey(projectId),
          context.previousTasks
        );
      }
      if (context?.previousTaskDetail) {
        queryClient.setQueryData(
          projectTaskDetailQueryKey(projectId, taskId),
          context.previousTaskDetail
        );
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(MY_TASKS_QUERY_KEY, context.previousMyTasks);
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
          queryKey: MY_TASKS_QUERY_KEY,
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
          queryKey: MY_TASKS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
      ]);
    },
  });
}
