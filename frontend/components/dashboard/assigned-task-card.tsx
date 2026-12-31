"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiFolder3Line,
  RiProgress3Line,
} from "@remixicon/react";
import { SPRING_SNAPPY } from "@/components/landing/motion-primitives";
import type {
  DashboardTaskItem,
  TaskPriority,
  TaskStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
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
    year: "numeric",
  }).format(parsed);
}

interface AssignedTaskCardProps {
  task: DashboardTaskItem;
}

export function AssignedTaskCard({ task }: AssignedTaskCardProps) {
  const formattedDueDate = formatDueDate(task.dueDate);
  const isCompleted = task.status === "completed";
  const isInProgress = task.status === "in_progress";
  const isOverdue =
    !isCompleted &&
    Boolean(
      task.dueDate &&
        task.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10)
    );

  return (
    <motion.article
      whileHover={{ y: -1.5 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group rounded-xl border bg-background/60 transition-[border-color,box-shadow] duration-200 hover:shadow-2xs",
        isOverdue
          ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
          : isInProgress
            ? "border-amber-500/25 hover:border-amber-500/45"
            : "border-border hover:border-primary/40"
      )}
    >
      <Link
        href={`/projects/${task.project.id}/tasks/${task.id}`}
        className="flex flex-col justify-between gap-3 p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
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
            <h3
              className={cn(
                "truncate text-sm font-medium transition-colors group-hover:text-primary",
                isCompleted
                  ? "text-muted-foreground line-through"
                  : "text-foreground"
              )}
            >
              {task.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <RiFolder3Line className="size-3.5" aria-hidden="true" />
                <span className="truncate">{task.project.title}</span>
              </span>
              {formattedDueDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-mono text-[11px]",
                      isOverdue && "font-medium text-destructive"
                    )}
                  >
                    <RiCalendarLine className="size-3.5" aria-hidden="true" />
                    <span>
                      Due {formattedDueDate}
                      {isOverdue ? " · Overdue" : ""}
                    </span>
                  </span>
                </>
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
              task.priority === "low" && "bg-muted text-muted-foreground"
            )}
          >
            {TASK_PRIORITY_LABELS[task.priority]}
          </span>

          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-medium",
              task.status === "completed" && "bg-primary/12 text-primary",
              task.status === "in_progress" &&
                "bg-secondary text-secondary-foreground",
              task.status === "todo" && "bg-muted text-muted-foreground"
            )}
          >
            {TASK_STATUS_LABELS[task.status]}
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
