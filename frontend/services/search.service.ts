import { apiRequest } from "@/lib/api-client";
import type { WorkspaceSearchResponse } from "@/types/dashboard";

export const searchService = {
  searchWorkspace: (query: string) =>
    apiRequest<WorkspaceSearchResponse>(
      `/api/v1/search?q=${encodeURIComponent(query.trim())}`,
      {
        method: "GET",
      }
    ),
};
