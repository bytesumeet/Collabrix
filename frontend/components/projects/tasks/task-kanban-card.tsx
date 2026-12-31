"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiCalendarLine,
  RiDraggable,
  RiLoader4Line,
  RiUserLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import type { ProjectTaskItem, TaskStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function formatDueDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

interface TaskKanbanCardProps {
  task: ProjectTaskItem;
  assigneeUsername?: string;
  canEdit: boolean;
  isUpdating: boolean;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, task: ProjectTaskItem) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
}

export function TaskKanbanCard({
  task,
  assigneeUsername,
  canEdit,
  isUpdating,
  onDragStart,
  onStatusChange,
}: TaskKanbanCardProps) {
  const dueDate = formatDueDate(task.dueDate);
  const isCompleted = task.status === "completed";
  const isInProgress = task.status === "in_progress";
  const isOverdue =
    !isCompleted &&
    Boolean(
      task.dueDate &&
        task.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10)
    );

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
      whileHover={{ y: -1.5 }}
    >
      <div
        draggable={canEdit && !isUpdating}
        onDragStart={(e) => onDragStart(e, task)}
        className={cn(
          "group rounded-xl border bg-card p-3.5 shadow-2xs transition-[border-color,box-shadow,opacity] duration-150 hover:shadow-xs",
          isOverdue
            ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
            : isInProgress
              ? "border-amber-500/25 hover:border-amber-500/45"
              : "border-border hover:border-primary/40",
          canEdit && !isUpdating && "cursor-grab active:cursor-grabbing",
          isUpdating && "opacity-70"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/projects/${task.projectId}/tasks/${task.id}`}
            className="min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h4
              className={cn(
                "line-clamp-2 font-heading text-sm font-semibold transition-colors group-hover:text-primary",
                isCompleted
                  ? "text-muted-foreground line-through"
                  : "text-card-foreground"
              )}
            >
              {task.title}
            </h4>
          </Link>

          {canEdit && (
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-muted-foreground"
            >
              {isUpdating ? (
                <RiLoader4Line className="size-4 animate-spin text-primary" />
              ) : (
                <RiDraggable className="size-4" />
              )}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <TaskPriorityBadge priority={task.priority} />

          {dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-mono text-[11px]",
                isOverdue
                  ? "font-medium text-destructive"
                  : "text-muted-foreground"
              )}
            >
              <RiCalendarLine className="size-3" aria-hidden="true" />
              <span>
                {dueDate}
                {isOverdue ? " · Overdue" : ""}
              </span>
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <span className="inline-flex min-w-0 items-center gap-1 font-mono text-[11px] text-muted-foreground">
            <RiUserLine className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {assigneeUsername ? `@${assigneeUsername}` : "Unassigned"}
            </span>
          </span>

          {canEdit && (
            <div
              className="w-36 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <SelectDropdown
                ariaLabel={`Change status for ${task.title}`}
                value={task.status}
                disabled={isUpdating}
                onChange={(nextStatus) => {
                  if (nextStatus === task.status) return;
                  onStatusChange(task.id, nextStatus as TaskStatus);
                }}
                options={[
                  { value: "todo", label: "To Do" },
                  { value: "in_progress", label: "In Progress" },
                  {
                    value: "completed",
                    label:
                      task.status !== "completed" &&
                      task.latestSubmissionStatus !== "approved"
                        ? "Completed (Locked)"
                        : "Completed",
                    disabled:
                      task.status !== "completed" &&
                      task.latestSubmissionStatus !== "approved",
                  },
                ]}
                className="h-7 rounded-lg px-2 text-[11px] font-medium"
              />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
