"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import {
  NOTIFICATIONS_QUERY_KEY,
  UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
} from "@/hooks/use-notifications";
import {
  projectActivityQueryKey,
  projectDetailsQueryKey,
  projectMembersQueryKey,
  projectTasksQueryKey,
} from "@/hooks/use-projects";
import {
  MY_TASKS_QUERY_KEY,
  projectTaskActivityQueryKey,
  projectTaskCommentsQueryKey,
  projectTaskDetailQueryKey,
  projectTaskSubmissionsQueryKey,
} from "@/hooks/use-tasks";
import { API_BASE_URL, attemptTokenRefresh } from "@/lib/api-client";

interface ProjectTaskPayload {
  projectId: string;
  taskId: string;
}

interface ProjectPayload {
  projectId: string;
}

const MAX_BACKOFF_MS = 30_000;

export function useRealtimeUpdates(enabled: boolean) {
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let activeController: AbortController | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const handleEvent = (eventName: string, rawData: string) => {
      if (!eventName || eventName === "ping") return;

      let payload: Record<string, unknown> = {};
      if (rawData) {
        try {
          payload = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          return;
        }
      }

      switch (eventName) {
        case "connected": {
          attempt = 0;
          break;
        }
        case "notification:created":
        case "notification:read":
        case "notification:read_all":
        case "notification:deleted": {
          void queryClient.invalidateQueries({
            queryKey: NOTIFICATIONS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
          });
          break;
        }
        case "comment:created":
        case "comment:updated":
        case "comment:deleted": {
          const { projectId, taskId } = payload as unknown as ProjectTaskPayload;
          if (projectId && taskId) {
            void queryClient.invalidateQueries({
              queryKey: projectTaskCommentsQueryKey(projectId, taskId),
            });
          }
          break;
        }
        case "submission:created":
        case "submission:reviewed": {
          const { projectId, taskId } = payload as unknown as ProjectTaskPayload;
          if (projectId && taskId) {
            void queryClient.invalidateQueries({
              queryKey: projectTaskSubmissionsQueryKey(projectId, taskId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectTaskDetailQueryKey(projectId, taskId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectTasksQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: MY_TASKS_QUERY_KEY,
            });
          }
          break;
        }
        case "task:created":
        case "task:updated":
        case "task:deleted": {
          const { projectId, taskId } = payload as unknown as ProjectTaskPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectTasksQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
            if (taskId) {
              void queryClient.invalidateQueries({
                queryKey: projectTaskDetailQueryKey(projectId, taskId),
              });
            }
          }
          void queryClient.invalidateQueries({ queryKey: MY_TASKS_QUERY_KEY });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          break;
        }
        case "activity:created": {
          const { projectId, taskId } = payload as unknown as ProjectTaskPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectActivityQueryKey(projectId),
            });
            if (taskId) {
              void queryClient.invalidateQueries({
                queryKey: projectTaskActivityQueryKey(projectId, taskId),
              });
            }
          }
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          break;
        }
        case "project:updated": {
          const { projectId } = payload as unknown as ProjectPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
          }
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          break;
        }
        case "membership:changed": {
          const { projectId } = payload as unknown as ProjectPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectMembersQueryKey(projectId),
            });
          }
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          break;
        }
      }
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      const base = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
      const jitter = Math.floor(Math.random() * 400);
      attempt += 1;
      reconnectTimer = window.setTimeout(() => {
        void connect();
      }, base + jitter);
    };

    const connect = async () => {
      if (cancelled) return;

      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/realtime`, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "text/event-stream" },
          signal: controller.signal,
        });

        if (response.status === 401) {
          const refreshed = await attemptTokenRefresh();
          if (refreshed && !cancelled) {
            void connect();
          }
          return;
        }

        if (!response.ok || !response.body) {
          scheduleReconnect();
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let currentEvent = "";
        let currentDataLines: string[] = [];

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line === "") {
              if (currentEvent || currentDataLines.length > 0) {
                handleEvent(
                  currentEvent || "message",
                  currentDataLines.join("\n")
                );
              }
              currentEvent = "";
              currentDataLines = [];
            } else if (line.startsWith("event:")) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              currentDataLines.push(line.slice(5).trimStart());
            }
          }
        }

        if (!cancelled) {
          scheduleReconnect();
        }
      } catch (error) {
        if (
          cancelled ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        scheduleReconnect();
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      activeController?.abort();
    };
  }, [enabled, queryClient]);
}
