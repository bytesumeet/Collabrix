import { apiRequest } from "@/lib/api-client";
import type { CreateProjectFormInput } from "@/schemas/project.schema";
import type { UserProjectItem } from "@/types/dashboard";

export const projectService = {
  getUserProjects: () =>
    apiRequest<UserProjectItem[]>("/api/v1/projects", {
      method: "GET",
    }),

  createProject: (payload: CreateProjectFormInput) =>
    apiRequest<Omit<UserProjectItem, "role">>("/api/v1/projects", {
      method: "POST",
      body: {
        title: payload.title,
        ...(payload.description ? { description: payload.description } : {}),
      },
    }),
};
