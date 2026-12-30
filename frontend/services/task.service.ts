import { apiRequest } from "@/lib/api-client";
import type {
  CreateTaskFormInput,
  UpdateTaskFormInput,
} from "@/schemas/task.schema";
import type { ProjectTaskItem, TaskStatus } from "@/types/dashboard";

export const taskService = {
  getMyAssignedTasks: () =>
    apiRequest<ProjectTaskItem[]>("/api/v1/tasks/me", {
      method: "GET",
    }),

  getProjectTasks: (projectId: string) =>
    apiRequest<ProjectTaskItem[]>(`/api/v1/projects/${projectId}/tasks`, {
      method: "GET",
    }),

  getTaskById: (projectId: string, taskId: string) =>
    apiRequest<ProjectTaskItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "GET",
      }
    ),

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

  updateTask: (
    projectId: string,
    taskId: string,
    payload: UpdateTaskFormInput
  ) =>
    apiRequest<ProjectTaskItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        body: {
          title: payload.title,
          description: payload.description?.trim()
            ? payload.description.trim()
            : null,
          status: payload.status,
          priority: payload.priority,
          assignedTo: payload.assignedTo ? payload.assignedTo : null,
          dueDate: payload.dueDate ? payload.dueDate : null,
        },
      }
    ),

  updateTaskStatus: (projectId: string, taskId: string, status: TaskStatus) =>
    apiRequest<ProjectTaskItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        body: { status },
      }
    ),

  deleteTask: (projectId: string, taskId: string) =>
    apiRequest<ProjectTaskItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "DELETE",
      }
    ),
};
