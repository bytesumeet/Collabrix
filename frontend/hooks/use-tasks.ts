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
  ApproveSubmissionFormInput,
  CreateTaskFormInput,
  RequestChangesSubmissionFormInput,
  TaskCommentFormInput,
  TaskSubmissionFormInput,
  UpdateTaskFormInput,
} from "@/schemas/task.schema";
import { taskService } from "@/services/task.service";
import type { ProjectTaskItem, TaskStatus } from "@/types/dashboard";

export const projectTaskDetailQueryKey = (projectId: string, taskId: string) =>
  ["projects", projectId, "tasks", taskId] as const;

export const projectTaskCommentsQueryKey = (
  projectId: string,
  taskId: string
) => ["projects", projectId, "tasks", taskId, "comments"] as const;

export const projectTaskActivityQueryKey = (
  projectId: string,
  taskId: string
) => ["projects", projectId, "tasks", taskId, "activity"] as const;

export const projectTaskSubmissionsQueryKey = (
  projectId: string,
  taskId: string
) => ["projects", projectId, "tasks", taskId, "submissions"] as const;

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
          queryKey: projectTaskActivityQueryKey(projectId, taskId),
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
          queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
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

export function useTaskComments(
  projectId: string | null,
  taskId: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: projectTaskCommentsQueryKey(projectId ?? "", taskId ?? ""),
    queryFn: async () => {
      const response = await taskService.getTaskComments(projectId!, taskId!);
      return response.data;
    },
    enabled: Boolean(projectId) && Boolean(taskId) && enabled,
  });
}

export function useCreateTaskComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TaskCommentFormInput) =>
      taskService.createTaskComment(projectId, taskId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskCommentsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useUpdateTaskComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      commentId,
      payload,
    }: {
      commentId: string;
      payload: TaskCommentFormInput;
    }) => taskService.updateTaskComment(projectId, taskId, commentId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskCommentsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useDeleteTaskComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) =>
      taskService.deleteTaskComment(projectId, taskId, commentId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskCommentsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useTaskActivity(
  projectId: string | null,
  taskId: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: projectTaskActivityQueryKey(projectId ?? "", taskId ?? ""),
    queryFn: async () => {
      const response = await taskService.getTaskActivity(projectId!, taskId!);
      return response.data;
    },
    enabled: Boolean(projectId) && Boolean(taskId) && enabled,
  });
}

export function useTaskSubmissions(
  projectId: string | null,
  taskId: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: projectTaskSubmissionsQueryKey(projectId ?? "", taskId ?? ""),
    queryFn: async () => {
      const response = await taskService.getTaskSubmissions(projectId!, taskId!);
      return response.data;
    },
    enabled: Boolean(projectId) && Boolean(taskId) && enabled,
  });
}

export function useCreateTaskSubmission(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TaskSubmissionFormInput) =>
      taskService.createTaskSubmission(projectId, taskId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskActivityQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: MY_TASKS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useResubmitTaskSubmission(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      submissionId,
      payload,
    }: {
      submissionId: string;
      payload: TaskSubmissionFormInput;
    }) =>
      taskService.resubmitTaskSubmission(projectId, taskId, submissionId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskActivityQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: MY_TASKS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useApproveTaskSubmission(projectId: string, taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      submissionId,
      payload,
    }: {
      submissionId: string;
      payload?: ApproveSubmissionFormInput;
    }) =>
      taskService.approveTaskSubmission(projectId, taskId, submissionId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskActivityQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: MY_TASKS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useRequestChangesTaskSubmission(
  projectId: string,
  taskId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      submissionId,
      payload,
    }: {
      submissionId: string;
      payload: RequestChangesSubmissionFormInput;
    }) =>
      taskService.requestChangesTaskSubmission(
        projectId,
        taskId,
        submissionId,
        payload
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskActivityQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTaskDetailQueryKey(projectId, taskId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectTasksQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: MY_TASKS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: USER_PROJECTS_QUERY_KEY,
        }),
      ]);
    },
  });
}
