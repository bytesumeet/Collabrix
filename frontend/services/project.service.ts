import { apiRequest } from "@/lib/api-client";
import type {
  CreateProjectFormInput,
  UpdateProjectFormInput,
} from "@/schemas/project.schema";
import type {
  ActivityFeedItem,
  InsightsRange,
  ProjectDetails,
  ProjectInsightsData,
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

  getProjectInsights: (projectId: string, range: InsightsRange = "all") =>
    apiRequest<ProjectInsightsData>(
      `/api/v1/projects/${projectId}/insights?range=${range}`,
      {
        method: "GET",
      }
    ),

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
        ...(payload.status ? { status: payload.status } : {}),
        ...(payload.dueDate ? { dueDate: payload.dueDate } : {}),
      },
    }),

  updateProject: (
    projectId: string,
    payload: Partial<UpdateProjectFormInput>
  ) => {
    const body: Record<string, unknown> = {};
    if (payload.title !== undefined) body.title = payload.title;
    if (payload.description !== undefined) {
      body.description =
        payload.description && payload.description.length > 0
          ? payload.description
          : null;
    }
    if (payload.status !== undefined) body.status = payload.status;
    if (payload.dueDate !== undefined) {
      body.dueDate =
        payload.dueDate && payload.dueDate.length > 0
          ? payload.dueDate
          : null;
    }

    return apiRequest<Omit<UserProjectItem, "role">>(
      `/api/v1/projects/${projectId}`,
      {
        method: "PATCH",
        body,
      }
    );
  },

  deleteProject: (projectId: string) =>
    apiRequest<{ id: string; title: string }>(`/api/v1/projects/${projectId}`, {
      method: "DELETE",
    }),

  getCalendarData: () =>
    apiRequest<{
      projects: Array<
        Pick<UserProjectItem, "id" | "title" | "status" | "dueDate">
      >;
      tasks: Array<{
        id: string;
        projectId: string;
        projectTitle: string;
        title: string;
        status: ProjectTaskItem["status"];
        priority: ProjectTaskItem["priority"];
        assignedTo: string | null;
        assigneeUsername: string | null;
        dueDate: string;
      }>;
    }>("/api/v1/calendar", {
      method: "GET",
    }),
};
