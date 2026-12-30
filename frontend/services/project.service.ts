import { apiRequest } from "@/lib/api-client";
import type {
  CreateProjectFormInput,
  UpdateProjectFormInput,
} from "@/schemas/project.schema";
import type {
  ActivityFeedItem,
  ProjectDetails,
  ProjectMemberDetail,
  ProjectTaskItem,
  UpdatableProjectRole,
  UserProjectItem,
} from "@/types/dashboard";

export const projectService = {
  getUserProjects: () =>
    apiRequest<UserProjectItem[]>("/api/v1/projects", {
      method: "GET",
    }),

  getProjectById: (projectId: string) =>
    apiRequest<ProjectDetails>(`/api/v1/projects/${projectId}`, {
      method: "GET",
    }),

  getProjectTasks: (projectId: string) =>
    apiRequest<ProjectTaskItem[]>(`/api/v1/projects/${projectId}/tasks`, {
      method: "GET",
    }),

  getProjectActivity: (projectId: string) =>
    apiRequest<ActivityFeedItem[]>(`/api/v1/projects/${projectId}/activity`, {
      method: "GET",
    }),

  getProjectMembers: (projectId: string) =>
    apiRequest<ProjectMemberDetail[]>(`/api/v1/projects/${projectId}/members`, {
      method: "GET",
    }),

  updateProjectMemberRole: (
    projectId: string,
    targetUserId: string,
    role: UpdatableProjectRole
  ) =>
    apiRequest<{
      id: string;
      projectId: string;
      userId: string;
      role: UpdatableProjectRole;
      createdAt: string;
      updatedAt: string;
    }>(`/api/v1/projects/${projectId}/members/${targetUserId}/role`, {
      method: "PATCH",
      body: { role },
    }),

  removeProjectMember: (projectId: string, targetUserId: string) =>
    apiRequest<{
      id: string;
      projectId: string;
      userId: string;
      role: string;
      createdAt: string;
      updatedAt: string;
    }>(`/api/v1/projects/${projectId}/members/${targetUserId}`, {
      method: "DELETE",
    }),

  createProject: (payload: CreateProjectFormInput) =>
    apiRequest<Omit<UserProjectItem, "role">>("/api/v1/projects", {
      method: "POST",
      body: {
        title: payload.title,
        ...(payload.description ? { description: payload.description } : {}),
      },
    }),

  updateProject: (projectId: string, payload: UpdateProjectFormInput) =>
    apiRequest<Omit<UserProjectItem, "role">>(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      body: {
        title: payload.title,
        description:
          payload.description && payload.description.length > 0
            ? payload.description
            : null,
        status: payload.status,
        dueDate:
          payload.dueDate && payload.dueDate.length > 0
            ? payload.dueDate
            : null,
      },
    }),

  deleteProject: (projectId: string) =>
    apiRequest<{ id: string; title: string }>(`/api/v1/projects/${projectId}`, {
      method: "DELETE",
    }),
};
