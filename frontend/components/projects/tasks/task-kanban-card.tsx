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
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/landing/motion-primitives";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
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
          "group rounded-xl border border-border bg-card p-3.5 shadow-2xs transition-[border-color,box-shadow,opacity] duration-150 hover:border-primary/40 hover:shadow-xs",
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
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <RiCalendarLine className="size-3" aria-hidden="true" />
              <span>{dueDate}</span>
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
            <motion.select
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
              aria-label={`Change status for ${task.title}`}
              value={task.status}
              disabled={isUpdating}
              onChange={(e) =>
                onStatusChange(task.id, e.target.value as TaskStatus)
              }
              className="h-6 rounded-md border border-border bg-background px-1.5 text-[11px] font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option
                value="completed"
                disabled={
                  task.status !== "completed" &&
                  task.latestSubmissionStatus !== "approved"
                }
              >
                Completed
                {task.status !== "completed" &&
                task.latestSubmissionStatus !== "approved"
                  ? " (Needs Approval)"
                  : ""}
              </option>
            </motion.select>
          )}
        </div>
      </div>
    </motion.div>
  );
}
