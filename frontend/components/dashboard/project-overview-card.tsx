"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { RiArrowRightLine, RiFolder3Line } from "@remixicon/react";
import { SPRING_SNAPPY } from "@/components/landing/motion-primitives";
import { buttonVariants } from "@/components/ui/button";
import type {
  DashboardProjectItem,
  ProjectRole,
  ProjectStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  on_hold: "On Hold",
  completed: "Completed",
};

const ROLE_LABELS: Record<ProjectRole, string> = {
  project_owner: "Project Owner",
  project_admin: "Project Admin",
  member: "Member",
};

interface ProjectOverviewCardProps {
  project: DashboardProjectItem;
}

export function ProjectOverviewCard({ project }: ProjectOverviewCardProps) {
  const isCompleted = project.status === "completed";
  const isOnHold = project.status === "on_hold";
  const isPlanning = project.status === "planning";
  const isOverdue =
    !isCompleted &&
    Boolean(
      project.dueDate &&
        project.dueDate.slice(0, 10) < new Date().toISOString().slice(0, 10)
    );

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group flex flex-col justify-between gap-4 rounded-xl border bg-background/60 p-4 transition-[border-color,box-shadow] duration-200 hover:shadow-xs",
        isOverdue
          ? "border-destructive/35 bg-destructive/[0.03] hover:border-destructive/55"
          : isOnHold
            ? "border-amber-500/25 hover:border-amber-500/45"
            : isPlanning
              ? "border-sky-500/20 hover:border-sky-500/40"
              : "border-border hover:border-primary/40"
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                isOverdue
                  ? "bg-destructive/12 text-destructive"
                  : isOnHold
                    ? "bg-amber-500/12 text-amber-500 dark:text-amber-400"
                    : isPlanning
                      ? "bg-sky-500/12 text-sky-500 dark:text-sky-400"
                      : "bg-primary/10 text-primary"
              )}
            >
              <RiFolder3Line className="size-4" aria-hidden="true" />
            </span>
            <h3 className="truncate font-heading text-sm font-semibold text-foreground">
              {project.title}
            </h3>
          </div>

          <span
            className={cn(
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
            )}
          >
            {isOverdue ? "Overdue" : STATUS_LABELS[project.status]}
          </span>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {project.description?.trim() || "No project description provided."}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
        <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          {ROLE_LABELS[project.role]}
        </span>

        <Link
          href={`/projects/${project.id}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "xs" }),
            "gap-1 text-xs text-primary hover:text-primary"
          )}
        >
          <span>View project</span>
          <RiArrowRightLine
            className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </motion.article>
  );
}
