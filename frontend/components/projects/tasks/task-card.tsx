"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiArrowRightLine,
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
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
  const dueDate = formatDueDate(task.dueDate);

  return (
    <motion.article
      variants={fadeUpVariants}
      whileHover={{ y: -1.5 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "relative flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-xs sm:flex-row sm:items-center sm:p-5",
        menuOpen ? "z-30" : "z-0"
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {isCompleted ? (
          <RiCheckboxCircleFill
            className="mt-0.5 size-4.5 shrink-0 text-primary"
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
            className="group/title inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h3
              className={cn(
                "font-heading text-sm font-semibold transition-colors group-hover/title:text-primary sm:text-base",
                isCompleted
                  ? "text-muted-foreground line-through"
                  : "text-card-foreground"
              )}
            >
              {task.title}
            </h3>
            <RiArrowRightLine
              className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover/title:translate-x-0.5 group-hover/title:text-primary group-hover/title:opacity-100"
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
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <RiCalendarLine className="size-3.5" aria-hidden="true" />
                <span>Due {dueDate}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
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
