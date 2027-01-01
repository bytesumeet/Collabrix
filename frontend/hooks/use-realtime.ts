"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import {
  MY_INCOMING_INVITATIONS_QUERY_KEY,
  MY_PENDING_INVITATIONS_QUERY_KEY,
  projectInvitationsQueryKey,
} from "@/hooks/use-invitations";
import {
  NOTIFICATIONS_QUERY_KEY,
  UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
} from "@/hooks/use-notifications";
import {
  CALENDAR_QUERY_KEY,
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
const HEARTBEAT_TIMEOUT_MS = 35_000;

export function useRealtimeUpdates(userId: string | null) {
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let authStopped = false;
    let activeController: AbortController | null = null;
    let reconnectTimer: number | null = null;
    let watchdogTimer: number | null = null;
    let attempt = 0;
    let hasConnectedOnce = false;
    let lastActivityAt = Date.now();

    const clearWatchdog = () => {
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    };

    const resetWatchdog = (controller: AbortController) => {
      lastActivityAt = Date.now();
      clearWatchdog();
      watchdogTimer = window.setTimeout(() => {
        if (!cancelled && activeController === controller) {
          controller.abort();
        }
      }, HEARTBEAT_TIMEOUT_MS);
    };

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
          if (hasConnectedOnce) {
            void queryClient.invalidateQueries({ refetchType: "active" });
          }
          hasConnectedOnce = true;
          break;
        }
        case "notification:created":
        case "notification:read":
        case "notification:read_all":
        case "notification:deleted":
        case "notification:cleared": {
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
              queryKey: projectDetailsQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: ["projects", projectId, "insights"],
            });
            void queryClient.invalidateQueries({
              queryKey: projectActivityQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: MY_TASKS_QUERY_KEY,
            });
            void queryClient.invalidateQueries({
              queryKey: USER_PROJECTS_QUERY_KEY,
            });
            void queryClient.invalidateQueries({
              queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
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
            void queryClient.invalidateQueries({
              queryKey: ["projects", projectId, "insights"],
            });
            if (taskId) {
              void queryClient.invalidateQueries({
                queryKey: projectTaskDetailQueryKey(projectId, taskId),
              });
            }
          }
          void queryClient.invalidateQueries({ queryKey: MY_TASKS_QUERY_KEY });
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: CALENDAR_QUERY_KEY,
          });
          break;
        }
        case "activity:created": {
          const { projectId, taskId } = payload as unknown as ProjectTaskPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectActivityQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: ["projects", projectId, "insights"],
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
        case "project:created": {
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: CALENDAR_QUERY_KEY,
          });
          break;
        }
        case "project:updated": {
          const { projectId } = payload as unknown as ProjectPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: ["projects", projectId, "insights"],
            });
          }
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: CALENDAR_QUERY_KEY,
          });
          break;
        }
        case "project:deleted": {
          const { projectId } = payload as unknown as ProjectPayload;
          if (projectId) {
            queryClient.removeQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
            queryClient.removeQueries({
              queryKey: projectTasksQueryKey(projectId),
            });
            queryClient.removeQueries({
              queryKey: projectMembersQueryKey(projectId),
            });
            queryClient.removeQueries({
              queryKey: projectActivityQueryKey(projectId),
            });
            queryClient.removeQueries({
              queryKey: projectInvitationsQueryKey(projectId),
            });
            queryClient.removeQueries({
              queryKey: ["projects", projectId, "insights"],
            });
          }
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: MY_TASKS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: MY_PENDING_INVITATIONS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: MY_INCOMING_INVITATIONS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: CALENDAR_QUERY_KEY,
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
              queryKey: ["projects", projectId, "insights"],
            });
            void queryClient.invalidateQueries({
              queryKey: projectMembersQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectInvitationsQueryKey(projectId),
            });
          }
          void queryClient.invalidateQueries({
            queryKey: USER_PROJECTS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: CALENDAR_QUERY_KEY,
          });
          break;
        }
        case "invitation:updated": {
          const { projectId } = payload as unknown as ProjectPayload;
          if (projectId) {
            void queryClient.invalidateQueries({
              queryKey: projectInvitationsQueryKey(projectId),
            });
            void queryClient.invalidateQueries({
              queryKey: projectDetailsQueryKey(projectId),
            });
          }
          void queryClient.invalidateQueries({
            queryKey: MY_PENDING_INVITATIONS_QUERY_KEY,
          });
          void queryClient.invalidateQueries({
            queryKey: MY_INCOMING_INVITATIONS_QUERY_KEY,
          });
          break;
        }
      }
    };

    const scheduleReconnect = () => {
      if (cancelled || authStopped) return;
      const base = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
      const jitter = Math.floor(Math.random() * 400);
      attempt += 1;
      reconnectTimer = window.setTimeout(() => {
        void connect();
      }, base + jitter);
    };

    const connect = async () => {
      if (cancelled || authStopped) return;

      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/realtime`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "text/event-stream" },
          signal: controller.signal,
        });

        if (response.status === 401) {
          const refreshed = await attemptTokenRefresh();
          if (refreshed && !cancelled) {
            void connect();
          } else {
            authStopped = true;
          }
          return;
        }

        if (!response.ok || !response.body) {
          scheduleReconnect();
          return;
        }

        resetWatchdog(controller);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let currentEvent = "";
        let currentDataLines: string[] = [];

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;

          resetWatchdog(controller);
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

        clearWatchdog();
        if (!cancelled) {
          scheduleReconnect();
        }
      } catch (error) {
        clearWatchdog();
        if (
          cancelled ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          if (!cancelled && activeController === controller) {
            scheduleReconnect();
          }
          return;
        }
        scheduleReconnect();
      }
    };

    const handleOnline = () => {
      if (cancelled || authStopped) return;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      attempt = 0;
      void connect();
    };

    const handleVisibilityChange = () => {
      if (cancelled || authStopped || document.visibilityState !== "visible") return;
      if (Date.now() - lastActivityAt > 20_000) {
        if (reconnectTimer !== null) {
          window.clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        attempt = 0;
        void connect();
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    void connect();

    return () => {
      cancelled = true;
      clearWatchdog();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      activeController?.abort();
    };
  }, [userId, queryClient]);
}
