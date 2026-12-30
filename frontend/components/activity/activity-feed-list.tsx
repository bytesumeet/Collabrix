"use client";

import Link from "next/link";
import {
  RiAddCircleLine,
  RiArrowLeftRightLine,
  RiCheckboxCircleFill,
  RiCheckDoubleLine,
  RiEditLine,
  RiErrorWarningLine,
  RiFileTextLine,
  RiFlagLine,
  RiHistoryLine,
  RiRestartLine,
  RiSendPlane2Line,
  RiUserSharedLine,
} from "@remixicon/react";
import { TASK_STATUS_LABEL_MAP } from "@/components/projects/tasks/task-status-dropdown";
import type {
  ActivityFeedItem,
  TaskActivityEventType,
  TaskStatus,
} from "@/types/dashboard";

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

function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatStatusLabel(value: unknown): string {
  if (typeof value === "string" && value in TASK_STATUS_LABEL_MAP) {
    return TASK_STATUS_LABEL_MAP[value as TaskStatus];
  }
  return typeof value === "string" ? value : "—";
}

function describeActivity(item: ActivityFeedItem): string {
  const meta = item.metadata ?? {};
  switch (item.eventType) {
    case "task_created":
      return "created task";
    case "task_completed":
      return "completed task";
    case "task_reopened":
      return "reopened task";
    case "status_changed":
      return meta.to
        ? `changed status to ${formatStatusLabel(meta.to)}`
        : "changed status on";
    case "priority_changed":
      return typeof meta.to === "string"
        ? `set priority to ${meta.to}`
        : "changed priority on";
    case "assignee_changed":
      return "updated assignee on";
    case "task_updated":
      return "updated task";
    case "submission_created":
      return "submitted work for";
    case "submission_resubmitted":
      return "resubmitted work for";
    case "submission_approved":
      return "approved submission on";
    case "submission_changes_requested":
      return "requested changes on";
    default:
      return "updated";
  }
}

interface ActivityFeedListProps {
  items: ActivityFeedItem[];
  showProject?: boolean;
}

export function ActivityFeedList({
  items,
  showProject = false,
}: ActivityFeedListProps) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const Icon = EVENT_ICONS[item.eventType] ?? RiHistoryLine;
        const href = item.task
          ? `/projects/${item.project.id}/tasks/${item.task.id}`
          : `/projects/${item.project.id}`;

        return (
          <li key={item.id}>
            <Link
              href={href}
              className="group flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3 transition-colors hover:border-border hover:bg-muted/40"
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs leading-relaxed text-foreground">
                  <span className="font-mono font-semibold">
                    {item.actor ? `@${item.actor.username}` : "System"}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    {describeActivity(item)}
                  </span>{" "}
                  {item.task && (
                    <span className="font-medium text-foreground group-hover:text-primary">
                      &ldquo;{item.task.title}&rdquo;
                    </span>
                  )}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted-foreground">
                  {showProject && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-foreground/80">
                      {item.project.title}
                    </span>
                  )}
                  <span>{formatRelativeTime(item.createdAt)}</span>
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
