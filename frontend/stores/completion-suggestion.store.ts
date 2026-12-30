"use client";

import { create } from "zustand";

interface CompletionSuggestionState {
  dismissedByProjectId: Record<string, boolean>;
  dismissProject: (projectId: string) => void;
  clearDismissal: (projectId: string) => void;
}

export const useCompletionSuggestionStore = create<CompletionSuggestionState>(
  (set) => ({
    dismissedByProjectId: {},
    dismissProject: (projectId) =>
      set((state) => {
        if (state.dismissedByProjectId[projectId]) return state;
        return {
          dismissedByProjectId: {
            ...state.dismissedByProjectId,
            [projectId]: true,
          },
        };
      }),
    clearDismissal: (projectId) =>
      set((state) => {
        if (!state.dismissedByProjectId[projectId]) return state;
        const next = { ...state.dismissedByProjectId };
        delete next[projectId];
        return { dismissedByProjectId: next };
      }),
  })
);
