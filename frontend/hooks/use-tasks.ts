"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DASHBOARD_OVERVIEW_QUERY_KEY } from "@/hooks/use-dashboard";
import { projectTasksQueryKey } from "@/hooks/use-projects";
import type { CreateTaskFormInput } from "@/schemas/task.schema";
import { taskService } from "@/services/task.service";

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
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
      ]);
    },
  });
}
