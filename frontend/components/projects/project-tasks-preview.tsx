"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowRightLine,
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiProgress3Line,
  RiTaskLine,
} from "@remixicon/react";
import { fadeUpVariants } from "@/components/landing/motion-primitives";
import { buttonVariants } from "@/components/ui/button";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

function formatDueDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

interface ProjectTasksPreviewProps {
  projectId: string;
  members: ProjectMemberItem[];
  tasks?: ProjectTaskItem[];
  isPending: boolean;
  isError: boolean;
}

export function ProjectTasksPreview({
  projectId,
  members,
  tasks,
  isPending,
  isError,
}: ProjectTasksPreviewProps) {
  const [statusFilter, setStatusFilter] = React.useState<"all" | TaskStatus>(
    "all"
  );
  const memberMap = new Map(members.map((m) => [m.userId, m.username]));
  const filteredTasks = React.useMemo(() => {
    const list = tasks ?? [];
    if (statusFilter === "all") return list.slice(0, 5);
    return list.filter((t) => t.status === statusFilter).slice(0, 5);
  }, [tasks, statusFilter]);

  return (
    <motion.section
      variants={fadeUpVariants}
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiTaskLine className="size-4" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-base font-semibold text-card-foreground">
            Project Tasks
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter project tasks"
            className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[11px]"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "todo", label: "To Do" },
                { id: "in_progress", label: "In Progress" },
                { id: "completed", label: "Completed" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  statusFilter === tab.id
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href={`/projects/${projectId}/tasks`}
            className={cn(
              buttonVariants({ variant: "ghost", size: "xs" }),
              "gap-1 text-xs text-primary hover:text-primary"
            )}
          >
            <span>View all ({tasks?.length ?? 0})</span>
            <RiArrowRightLine className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="space-y-2.5">
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
          >
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>Unable to load project tasks right now.</span>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <RiTaskLine className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
              {statusFilter === "all"
                ? "No tasks yet"
                : `No ${STATUS_LABELS[statusFilter]} tasks`}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {statusFilter === "all"
                ? "This project does not have any tasks yet."
                : "Try selecting another status tab or view all tasks."}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filteredTasks.map((task) => {
              const due = formatDueDate(task.dueDate);
              const isCompleted = task.status === "completed";
              const isInProgress = task.status === "in_progress";
              const isOverdue =
                !isCompleted &&
                Boolean(
                  task.dueDate &&
                    task.dueDate.slice(0, 10) <
                      new Date().toISOString().slice(0, 10)
                );
              const assigneeUsername = task.assignedTo
                ? memberMap.get(task.assignedTo)
                : undefined;

              return (
                <li
                  key={task.id}
                  className={cn(
                    "group relative flex cursor-pointer flex-col justify-between gap-2.5 rounded-xl border bg-background/60 p-3.5 transition-colors sm:flex-row sm:items-center",
                    isOverdue
                      ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
                      : isInProgress
                        ? "border-amber-500/25 hover:border-amber-500/45"
                        : "border-border/80 hover:border-primary/40"
                  )}
                >
                  <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                    {isCompleted ? (
                      <RiCheckboxCircleFill
                        className="mt-0.5 size-4 shrink-0 text-primary sm:mt-0"
                        aria-hidden="true"
                      />
                    ) : isOverdue ? (
                      <RiErrorWarningFill
                        className="mt-0.5 size-4 shrink-0 text-destructive sm:mt-0"
                        aria-hidden="true"
                      />
                    ) : isInProgress ? (
                      <RiProgress3Line
                        className="mt-0.5 size-4 shrink-0 text-amber-500 dark:text-amber-400 sm:mt-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <RiCheckboxBlankCircleLine
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground sm:mt-0"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <Link
                        href={`/projects/${projectId}/tasks/${task.id}`}
                        className={cn(
                          "block truncate text-sm font-medium transition-colors after:absolute after:inset-0 group-hover:text-primary",
                          isCompleted
                            ? "text-muted-foreground line-through"
                            : "text-foreground"
                        )}
                      >
                        {task.title}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {assigneeUsername && (
                          <span className="font-mono">@{assigneeUsername}</span>
                        )}
                        {due && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-mono",
                              isOverdue && "font-medium text-destructive"
                            )}
                          >
                            <RiCalendarLine
                              className="size-3"
                              aria-hidden="true"
                            />
                            <span>
                              Due {due}
                              {isOverdue ? " · Overdue" : ""}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-[11px] font-medium",
                        task.priority === "high" &&
                          "border border-primary/25 bg-primary/10 text-primary",
                        task.priority === "medium" &&
                          "bg-secondary text-secondary-foreground",
                        task.priority === "low" &&
                          "bg-muted text-muted-foreground"
                      )}
                    >
                      {PRIORITY_LABELS[task.priority]}
                    </span>
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-[11px] font-medium",
                        task.status === "completed" &&
                          "bg-primary/12 text-primary",
                        task.status === "in_progress" &&
                          "bg-secondary text-secondary-foreground",
                        task.status === "todo" &&
                          "bg-muted text-muted-foreground"
                      )}
                    >
                      {STATUS_LABELS[task.status]}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </motion.section>
  );
}
