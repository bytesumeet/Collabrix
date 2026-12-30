import { apiRequest } from "@/lib/api-client";
import type { CreateTaskFormInput } from "@/schemas/task.schema";
import type { ProjectTaskItem } from "@/types/dashboard";

export const taskService = {
  getProjectTasks: (projectId: string) =>
    apiRequest<ProjectTaskItem[]>(`/api/v1/projects/${projectId}/tasks`, {
      method: "GET",
    }),

  createTask: (projectId: string, payload: CreateTaskFormInput) =>
    apiRequest<ProjectTaskItem>(`/api/v1/projects/${projectId}/tasks`, {
      method: "POST",
      body: {
        title: payload.title,
        ...(payload.description ? { description: payload.description } : {}),
        priority: payload.priority,
        ...(payload.assignedTo ? { assignedTo: payload.assignedTo } : {}),
        ...(payload.dueDate ? { dueDate: payload.dueDate } : {}),
      },
    }),
};
