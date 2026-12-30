"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  RiAddCircleLine,
  RiAlertLine,
  RiArrowLeftRightLine,
  RiCheckboxCircleFill,
  RiCheckDoubleLine,
  RiEditLine,
  RiErrorWarningLine,
  RiFileTextLine,
  RiFlagLine,
  RiHistoryLine,
  RiRefreshLine,
  RiRestartLine,
  RiSendPlane2Line,
  RiUserSharedLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { TASK_STATUS_LABEL_MAP } from "@/components/projects/tasks/task-status-dropdown";
import { Button } from "@/components/ui/button";
import { useTaskActivity } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import type {
  ProjectMemberItem,
  TaskActivityEventType,
  TaskActivityItem,
  TaskStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const EVENT_ICONS: Record<TaskActivityEventType, typeof RiHistoryLine> = {
  task_created: RiAddCircleLine,
  task_updated: RiEditLine,
  status_changed: RiArrowLeftRightLine,
  priority_changed: RiFlagLine,
  assignee_changed: RiUserSharedLine,
  task_completed: RiCheckboxCircleFill,
  task_reopened: RiRestartLine,
  submission_created: RiFileTextLine,
  submission_resubmitted: RiSendPlane2Line,
  submission_approved: RiCheckDoubleLine,
  submission_changes_requested: RiErrorWarningLine,
};

function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function formatStatusValue(val: unknown): string {
  if (typeof val === "string" && val in TASK_STATUS_LABEL_MAP) {
    return TASK_STATUS_LABEL_MAP[val as TaskStatus];
  }
  return typeof val === "string" ? val : "—";
}

function formatAssigneeValue(
  val: unknown,
  memberMap: Map<string, string>
): string {
  if (val === null || val === undefined) return "Unassigned";
  if (typeof val === "string") {
    const username = memberMap.get(val);
    return username ? `@${username}` : "a member";
  }
  return "Unassigned";
}

function describeEvent(
  event: TaskActivityItem,
  memberMap: Map<string, string>
): { summary: string; detail?: string } {
  const meta = event.metadata ?? {};

  switch (event.eventType) {
    case "task_created":
      return { summary: "created this task" };
    case "task_completed":
      return {
        summary: "completed this task",
        detail:
          meta.from && meta.to
            ? `${formatStatusValue(meta.from)} → ${formatStatusValue(meta.to)}`
            : undefined,
      };
    case "task_reopened":
      return {
        summary: "reopened this task",
        detail:
          meta.from && meta.to
            ? `${formatStatusValue(meta.from)} → ${formatStatusValue(meta.to)}`
            : undefined,
      };
    case "status_changed":
      return {
        summary: "changed status",
        detail:
          meta.from && meta.to
            ? `${formatStatusValue(meta.from)} → ${formatStatusValue(meta.to)}`
            : undefined,
      };
    case "priority_changed":
      return {
        summary: "changed priority",
        detail:
          typeof meta.from === "string" && typeof meta.to === "string"
            ? `${PRIORITY_LABELS[meta.from] ?? meta.from} → ${PRIORITY_LABELS[meta.to] ?? meta.to}`
            : undefined,
      };
    case "assignee_changed":
      return {
        summary: "updated assignee",
        detail:
          "from" in meta || "to" in meta
            ? `${formatAssigneeValue(meta.from, memberMap)} → ${formatAssigneeValue(meta.to, memberMap)}`
            : undefined,
      };
    case "task_updated": {
      const fields = Array.isArray(meta.fields)
        ? meta.fields.filter((f): f is string => typeof f === "string")
        : [];
      return {
        summary: "updated task details",
        detail: fields.length > 0 ? `Fields: ${fields.join(", ")}` : undefined,
      };
    }
    case "submission_created":
      return { summary: "submitted work for review" };
    case "submission_resubmitted":
      return { summary: "resubmitted work for review" };
    case "submission_approved":
      return {
        summary: "approved the work submission",
        detail:
          typeof meta.feedback === "string" && meta.feedback.trim()
            ? `Feedback: ${meta.feedback}`
            : undefined,
      };
    case "submission_changes_requested":
      return {
        summary: "requested changes on the work submission",
        detail:
          typeof meta.feedback === "string" && meta.feedback.trim()
            ? `Feedback: ${meta.feedback}`
            : undefined,
      };
    default:
      return { summary: "updated this task" };
  }
}

interface TaskActivitySectionProps {
  projectId: string;
  taskId: string;
  members: ProjectMemberItem[];
}

export function TaskActivitySection({
  projectId,
  taskId,
  members,
}: TaskActivitySectionProps) {
  const activityQuery = useTaskActivity(projectId, taskId);
  const memberMap = React.useMemo(
    () => new Map(members.map((m) => [m.userId, m.username])),
    [members]
  );

  const events = activityQuery.data ?? [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT_EXPO }}
      aria-label="Task activity timeline"
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiHistoryLine className="size-4" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-base font-semibold text-card-foreground">
            Activity Timeline
          </h3>
        </div>
        {!activityQuery.isPending && !activityQuery.isError && (
          <span className="font-mono text-xs text-muted-foreground">
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
        )}
      </div>

      <div className="mt-4">
        {activityQuery.isPending ? (
          <div className="space-y-3" aria-label="Loading activity timeline">
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : activityQuery.isError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
          >
            <div className="flex items-center gap-2">
              <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {activityQuery.error instanceof ApiClientError
                  ? activityQuery.error.message
                  : "Unable to load activity timeline."}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void activityQuery.refetch()}
              className="gap-1.5 border-destructive/30 bg-background text-foreground"
            >
              <RiRefreshLine className="size-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <RiHistoryLine className="size-5" aria-hidden="true" />
            </div>
            <h4 className="mt-3 font-heading text-sm font-semibold text-foreground">
              No activity recorded yet
            </h4>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Task updates and status transitions will appear here in
              chronological order.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-px before:bg-border">
            {events.map((event) => {
              const Icon = EVENT_ICONS[event.eventType] ?? RiHistoryLine;
              const { summary, detail } = describeEvent(event, memberMap);
              const isCompleted = event.eventType === "task_completed";

              return (
                <li key={event.id} className="relative flex gap-3 pl-9">
                  <span
                    className={cn(
                      "absolute top-0.5 left-0 flex size-7 items-center justify-center rounded-full border border-border bg-card",
                      isCompleted ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs leading-relaxed text-foreground">
                      <span className="font-mono font-semibold">
                        @{event.actor.username}
                      </span>{" "}
                      <span className="text-muted-foreground">{summary}</span>
                    </p>

                    {detail && (
                      <p className="inline-block rounded-md border border-border bg-background/70 px-2 py-0.5 font-mono text-[11px] text-foreground">
                        {detail}
                      </p>
                    )}

                    <p className="font-mono text-[10px] text-muted-foreground">
                      {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </motion.section>
  );
}
