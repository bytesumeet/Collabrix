"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiArrowRightLine,
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiProgress3Line,
  RiUserLine,
} from "@remixicon/react";
import {
  SPRING_SNAPPY,
  fadeUpVariants,
} from "@/components/landing/motion-primitives";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { TaskStatusDropdown } from "@/components/projects/tasks/task-status-dropdown";
import type { ProjectTaskItem, TaskStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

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

function isTaskOverdue(status: TaskStatus, dueDate: string | null): boolean {
  if (status === "completed" || !dueDate) return false;
  const dueDay = dueDate.slice(0, 10);
  const todayDay = new Date().toISOString().slice(0, 10);
  return dueDay < todayDay;
}

interface TaskCardProps {
  task: ProjectTaskItem;
  assigneeUsername?: string;
  canEdit?: boolean;
  onStatusUpdated?: (nextStatus: TaskStatus) => void;
  onStatusError?: (message: string) => void;
}

export function TaskCard({
  task,
  assigneeUsername,
  canEdit = false,
  onStatusUpdated,
  onStatusError,
}: TaskCardProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const isCompleted = task.status === "completed";
  const isInProgress = task.status === "in_progress";
  const isOverdue = isTaskOverdue(task.status, task.dueDate);
  const dueDate = formatDueDate(task.dueDate);

  return (
    <motion.article
      variants={fadeUpVariants}
      whileHover={{ y: -1.5 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group relative flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border bg-card p-4 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:shadow-xs sm:flex-row sm:items-center sm:p-5",
        isOverdue
          ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
          : isInProgress
            ? "border-amber-500/25 hover:border-amber-500/45"
            : "border-border hover:border-primary/40",
        menuOpen ? "z-30" : "z-0"
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {isCompleted ? (
          <RiCheckboxCircleFill
            className="mt-0.5 size-4.5 shrink-0 text-primary"
            aria-hidden="true"
          />
        ) : isOverdue ? (
          <RiErrorWarningFill
            className="mt-0.5 size-4.5 shrink-0 text-destructive"
            aria-hidden="true"
          />
        ) : isInProgress ? (
          <RiProgress3Line
            className="mt-0.5 size-4.5 shrink-0 text-amber-500 dark:text-amber-400"
            aria-hidden="true"
          />
        ) : (
          <RiCheckboxBlankCircleLine
            className="mt-0.5 size-4.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}

        <div className="min-w-0 space-y-1">
          <Link
            href={`/projects/${task.projectId}/tasks/${task.id}`}
            className="inline-flex items-center gap-1.5 rounded-sm after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h3
              className={cn(
                "font-heading text-sm font-semibold transition-colors group-hover:text-primary sm:text-base",
                isCompleted
                  ? "text-muted-foreground line-through"
                  : "text-card-foreground"
              )}
            >
              {task.title}
            </h3>
            <RiArrowRightLine
              className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
              aria-hidden="true"
            />
          </Link>

          {task.description?.trim() && (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {task.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
            {assigneeUsername ? (
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <RiUserLine className="size-3.5" aria-hidden="true" />
                <span>@{assigneeUsername}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/75">
                <RiUserLine className="size-3.5" aria-hidden="true" />
                <span>Unassigned</span>
              </span>
            )}

            {dueDate && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-mono text-[11px]",
                  isOverdue && "font-medium text-destructive"
                )}
              >
                <RiCalendarLine className="size-3.5" aria-hidden="true" />
                <span>
                  Due {dueDate}
                  {isOverdue ? " · Overdue" : ""}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 flex shrink-0 items-center gap-2 self-end sm:self-center">
        <TaskPriorityBadge priority={task.priority} />
        <TaskStatusDropdown
          projectId={task.projectId}
          taskId={task.id}
          status={task.status}
          canEdit={canEdit}
          latestSubmissionStatus={task.latestSubmissionStatus}
          onOpenChange={setMenuOpen}
          onStatusUpdated={onStatusUpdated}
          onStatusError={onStatusError}
        />
      </div>
    </motion.article>
  );
}
