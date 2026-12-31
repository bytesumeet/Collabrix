"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  RiArrowRightLine,
  RiCalendarLine,
  RiFolder3Line,
} from "@remixicon/react";
import {
  SPRING_SNAPPY,
  fadeUpVariants,
} from "@/components/landing/motion-primitives";
import { buttonVariants } from "@/components/ui/button";
import type {
  ProjectRole,
  ProjectStatus,
  UserProjectItem,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  project_owner: "Project Owner",
  project_admin: "Project Admin",
  member: "Member",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  on_hold: "On Hold",
  completed: "Completed",
};

function formatCreatedDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface ProjectCardProps {
  project: UserProjectItem;
  layoutMode?: "grid" | "list";
}

export function ProjectCard({
  project,
  layoutMode = "grid",
}: ProjectCardProps) {
  const isList = layoutMode === "list";
  const isCompleted = project.status === "completed";
  const isOnHold = project.status === "on_hold";
  const isPlanning = project.status === "planning";
  const isOverdue =
    !isCompleted &&
    Boolean(
      project.dueDate &&
        project.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10)
    );

  const badgeLabel = isOverdue
    ? "Overdue"
    : PROJECT_STATUS_LABELS[project.status];

  const badgeClassName = cn(
    "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
    isOverdue &&
      "border border-destructive/25 bg-destructive/12 text-destructive",
    !isOverdue && isCompleted && "bg-primary/12 text-primary",
    !isOverdue &&
      isOnHold &&
      "border border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400",
    !isOverdue &&
      isPlanning &&
      "border border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-400"
  );

  return (
    <motion.article
      variants={fadeUpVariants}
      layout="position"
      whileHover={{ y: -2 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group rounded-2xl border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:shadow-sm",
        isOverdue
          ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
          : isOnHold
            ? "border-amber-500/25 hover:border-amber-500/45"
            : isPlanning
              ? "border-sky-500/20 hover:border-sky-500/40"
              : "border-border hover:border-primary/40",
        isList
          ? "flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          : "flex flex-col justify-between gap-4"
      )}
    >
      <div className={cn("min-w-0 space-y-2.5", isList && "flex-1")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
                isOverdue
                  ? "bg-destructive/12 text-destructive"
                  : isOnHold
                    ? "bg-amber-500/12 text-amber-500 dark:text-amber-400"
                    : isPlanning
                      ? "bg-sky-500/12 text-sky-500 dark:text-sky-400"
                      : "bg-primary/10 text-primary"
              )}
            >
              <RiFolder3Line className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-base font-semibold text-card-foreground">
                {project.title}
              </h3>
              <p
                className={cn(
                  "inline-flex items-center gap-1 font-mono text-[11px]",
                  isOverdue ? "font-medium text-destructive" : "text-muted-foreground"
                )}
              >
                <RiCalendarLine className="size-3" aria-hidden="true" />
                <span>
                  {isOverdue && project.dueDate
                    ? `Due ${formatCreatedDate(project.dueDate)} · Overdue`
                    : `Created ${formatCreatedDate(project.createdAt)}`}
                </span>
              </p>
            </div>
          </div>

          {!isList && <span className={badgeClassName}>{badgeLabel}</span>}
        </div>

        <p
          className={cn(
            "text-xs leading-relaxed text-muted-foreground",
            isList ? "line-clamp-1" : "line-clamp-2"
          )}
        >
          {project.description?.trim() || "No project description provided."}
        </p>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2.5",
          isList
            ? "shrink-0 sm:border-l sm:border-border/70 sm:pl-4"
            : "border-t border-border/70 pt-3.5"
        )}
      >
        <div className="flex items-center gap-2">
          {isList && (
            <span className={cn(badgeClassName, "px-2.5 py-1")}>
              {badgeLabel}
            </span>
          )}

          <span className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
            {PROJECT_ROLE_LABELS[project.role]}
          </span>
        </div>

        <Link
          href={`/projects/${project.id}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "gap-1.5 text-xs font-medium text-primary hover:text-primary"
          )}
        >
          <span>Open project</span>
          <RiArrowRightLine
            className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </motion.article>
  );
}
