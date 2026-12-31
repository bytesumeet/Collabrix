"use client";

import Link from "next/link";
import {
  RiCalendarEventLine,
  RiFlagLine,
  RiFolder3Line,
  RiUserLine,
} from "@remixicon/react";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { TaskStatusBadge } from "@/components/projects/tasks/task-status-badge";
import { formatFullDateLabel } from "@/components/calendar/calendar-utils";
import type {
  CalendarProjectDeadlineEvent,
  CalendarTaskEvent,
} from "@/hooks/use-projects";
import { cn } from "@/lib/utils";

interface CalendarTaskCardProps {
  event: CalendarTaskEvent;
  todayKey: string;
  compact?: boolean;
}

export function CalendarTaskCard({
  event,
  todayKey,
  compact = false,
}: CalendarTaskCardProps) {
  const isOverdue = event.status !== "completed" && event.dateKey < todayKey;
  const isCompleted = event.status === "completed";

  return (
    <Link
      href={`/projects/${event.projectId}/tasks/${event.id}`}
      className={cn(
        "group block rounded-xl border bg-card transition-colors hover:border-primary/40 hover:bg-muted/40",
        isOverdue
          ? "border-destructive/35 bg-destructive/5"
          : "border-border",
        compact ? "p-2.5" : "p-3.5"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary",
              isCompleted && "line-through opacity-75"
            )}
          >
            {event.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <RiFolder3Line className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.projectTitle}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <RiCalendarEventLine
                className="size-3 shrink-0"
                aria-hidden="true"
              />
              <span>{formatFullDateLabel(event.dateKey)}</span>
            </span>
            {event.assigneeUsername && (
              <span className="inline-flex items-center gap-1 font-mono">
                <RiUserLine className="size-3 shrink-0" aria-hidden="true" />
                <span>@{event.assigneeUsername}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {isOverdue && (
            <span className="rounded-md border border-destructive/30 bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-destructive">
              Overdue
            </span>
          )}
          <TaskPriorityBadge priority={event.priority} />
          <TaskStatusBadge status={event.status} />
        </div>
      </div>
    </Link>
  );
}

interface CalendarProjectDeadlineCardProps {
  event: CalendarProjectDeadlineEvent;
  todayKey: string;
}

export function CalendarProjectDeadlineCard({
  event,
  todayKey,
}: CalendarProjectDeadlineCardProps) {
  const isOverdue = event.status !== "completed" && event.dateKey < todayKey;

  return (
    <Link
      href={`/projects/${event.projectId}`}
      className={cn(
        "group flex items-center justify-between gap-3 rounded-xl border bg-primary/5 p-3 transition-colors hover:border-primary/40 hover:bg-primary/10",
        isOverdue ? "border-destructive/35" : "border-primary/20"
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <RiFlagLine className="size-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
            Project Deadline: {event.title}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {formatFullDateLabel(event.dateKey)}
          </p>
        </div>
      </div>

      <span className="shrink-0 rounded-md border border-primary/25 bg-background/70 px-2 py-0.5 font-mono text-[10px] font-medium text-primary capitalize">
        {event.status.replace("_", " ")}
      </span>
    </Link>
  );
}
