"use client";

import { motion } from "motion/react";
import { RiInformationLine, RiProgress3Line } from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  fadeUpVariants,
} from "@/components/landing/motion-primitives";
import {
  PROJECT_ROLE_LABELS,
  PROJECT_STATUS_LABELS,
} from "@/components/projects/project-card";
import type {
  ProjectDetails,
  ProjectRole,
  ProjectTaskItem,
} from "@/types/dashboard";

function formatDate(value: string | null): string {
  if (!value) return "Not set";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface ProjectInformationCardProps {
  project: ProjectDetails;
  currentUserRole?: ProjectRole;
  tasks?: ProjectTaskItem[];
  tasksPending: boolean;
  tasksError: boolean;
}

export function ProjectInformationCard({
  project,
  currentUserRole,
  tasks,
  tasksPending,
  tasksError,
}: ProjectInformationCardProps) {
  const totalTasks = tasks?.length ?? 0;
  const completedTasks =
    tasks?.filter((t) => t.status === "completed").length ?? 0;
  const inProgressTasks =
    tasks?.filter((t) => t.status === "in_progress").length ?? 0;
  const todoTasks = tasks?.filter((t) => t.status === "todo").length ?? 0;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <motion.section
      variants={fadeUpVariants}
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex items-center gap-2.5 border-b border-border/70 pb-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <RiInformationLine className="size-4" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-base font-semibold text-card-foreground">
          Project Information
        </h2>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="mt-1 font-medium text-foreground">
            {PROJECT_STATUS_LABELS[project.status]}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Your Role</dt>
          <dd className="mt-1 font-mono font-medium text-foreground">
            {currentUserRole ? PROJECT_ROLE_LABELS[currentUserRole] : "—"}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Due Date</dt>
          <dd className="mt-1 font-mono font-medium text-foreground">
            {formatDate(project.dueDate)}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Created</dt>
          <dd className="mt-1 font-mono font-medium text-foreground">
            {formatDate(project.createdAt)}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Last Activity</dt>
          <dd className="mt-1 font-mono font-medium text-foreground">
            {formatDate(project.lastActivityAt)}
          </dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Members</dt>
          <dd className="mt-1 font-mono font-medium text-foreground">
            {project.members.length}
          </dd>
        </div>
      </dl>

      {/* Progress derived strictly from actual backend tasks */}
      <div className="mt-6 rounded-xl border border-border/80 bg-background/60 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <RiProgress3Line
              className="size-4 text-primary"
              aria-hidden="true"
            />
            <span>Project Progress</span>
          </span>
          {!tasksPending && !tasksError && (
            <span className="font-mono font-semibold text-primary">
              {progressPercent}%
            </span>
          )}
        </div>

        {tasksPending ? (
          <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-muted" />
        ) : tasksError ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Unable to compute progress because project tasks could not be
            loaded.
          </p>
        ) : totalTasks === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            No tasks created in this project yet.
          </p>
        ) : (
          <>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                className="h-full rounded-full bg-primary"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
              <span className="font-mono">{completedTasks} completed</span>
              <span className="font-mono">{inProgressTasks} in progress</span>
              <span className="font-mono">{todoTasks} to do</span>
            </div>
          </>
        )}
      </div>
    </motion.section>
  );
}
