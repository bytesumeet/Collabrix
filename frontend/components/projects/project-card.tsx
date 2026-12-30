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

  return (
    <motion.article
      variants={fadeUpVariants}
      layout="position"
      whileHover={{ y: -2 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group rounded-2xl border border-border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-sm",
        isList
          ? "flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          : "flex flex-col justify-between gap-4"
      )}
    >
      <div className={cn("min-w-0 space-y-2.5", isList && "flex-1")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-150 group-hover:scale-105">
              <RiFolder3Line className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-base font-semibold text-card-foreground">
                {project.title}
              </h3>
              <p className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                <RiCalendarLine className="size-3" aria-hidden="true" />
                <span>Created {formatCreatedDate(project.createdAt)}</span>
              </p>
            </div>
          </div>

          {!isList && (
            <span
              className={cn(
                "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
                project.status === "completed" && "bg-primary/12 text-primary",
                project.status === "planning" &&
                  "bg-secondary text-secondary-foreground",
                project.status === "on_hold" && "bg-muted text-muted-foreground"
              )}
            >
              {PROJECT_STATUS_LABELS[project.status]}
            </span>
          )}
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
            <span
              className={cn(
                "shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium",
                project.status === "completed" && "bg-primary/12 text-primary",
                project.status === "planning" &&
                  "bg-secondary text-secondary-foreground",
                project.status === "on_hold" &&
                  "bg-muted text-muted-foreground"
              )}
            >
              {PROJECT_STATUS_LABELS[project.status]}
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
