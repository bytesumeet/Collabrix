import { apiRequest } from "@/lib/api-client";
import type {
  ApproveSubmissionFormInput,
  CreateTaskFormInput,
  RequestChangesSubmissionFormInput,
  TaskCommentFormInput,
  TaskSubmissionFormInput,
  UpdateTaskFormInput,
} from "@/schemas/task.schema";
import type {
  ProjectTaskItem,
  TaskActivityItem,
  TaskCommentItem,
  TaskStatus,
  TaskSubmissionItem,
} from "@/types/dashboard";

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

  getTaskComments: (projectId: string, taskId: string) =>
    apiRequest<TaskCommentItem[]>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      {
        method: "GET",
      }
    ),

  createTaskComment: (
    projectId: string,
    taskId: string,
    payload: TaskCommentFormInput
  ) =>
    apiRequest<TaskCommentItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      {
        method: "POST",
        body: payload,
      }
    ),

  updateTaskComment: (
    projectId: string,
    taskId: string,
    commentId: string,
    payload: TaskCommentFormInput
  ) =>
    apiRequest<TaskCommentItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      {
        method: "PATCH",
        body: payload,
      }
    ),

  deleteTaskComment: (projectId: string, taskId: string, commentId: string) =>
    apiRequest<{ id: string; taskId: string; projectId: string }>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      {
        method: "DELETE",
      }
    ),

  getTaskActivity: (projectId: string, taskId: string) =>
    apiRequest<TaskActivityItem[]>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/activity`,
      {
        method: "GET",
      }
    ),

  getTaskSubmissions: (projectId: string, taskId: string) =>
    apiRequest<TaskSubmissionItem[]>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "GET",
      }
    ),

  getTaskSubmissionById: (
    projectId: string,
    taskId: string,
    submissionId: string
  ) =>
    apiRequest<TaskSubmissionItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}`,
      {
        method: "GET",
      }
    ),

  createTaskSubmission: (
    projectId: string,
    taskId: string,
    payload: TaskSubmissionFormInput
  ) =>
    apiRequest<TaskSubmissionItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        body: payload,
      }
    ),

  resubmitTaskSubmission: (
    projectId: string,
    taskId: string,
    submissionId: string,
    payload: TaskSubmissionFormInput
  ) =>
    apiRequest<TaskSubmissionItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/resubmit`,
      {
        method: "PATCH",
        body: payload,
      }
    ),

  approveTaskSubmission: (
    projectId: string,
    taskId: string,
    submissionId: string,
    payload?: ApproveSubmissionFormInput
  ) =>
    apiRequest<TaskSubmissionItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/approve`,
      {
        method: "PATCH",
        body: payload ?? {},
      }
    ),

  requestChangesTaskSubmission: (
    projectId: string,
    taskId: string,
    submissionId: string,
    payload: RequestChangesSubmissionFormInput
  ) =>
    apiRequest<TaskSubmissionItem>(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/request-changes`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
};
