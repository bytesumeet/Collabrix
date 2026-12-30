"use client";

import { useQuery } from "@tanstack/react-query";
import { searchService } from "@/services/search.service";

export const workspaceSearchQueryKey = (query: string) =>
  ["workspace", "search", query.trim()] as const;

export function useWorkspaceSearch(query: string, enabled = true) {
  const trimmed = query.trim();

  return useQuery({
    queryKey: workspaceSearchQueryKey(trimmed),
    queryFn: async () => {
      const response = await searchService.searchWorkspace(trimmed);
      return response.data;
    },
    enabled: enabled && trimmed.length > 0,
    staleTime: 15_000,
    retry: false,
  });
}
