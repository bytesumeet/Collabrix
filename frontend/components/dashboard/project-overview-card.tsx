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
  project_owner: "Owner",
  project_admin: "Admin",
  member: "Member",
};

interface ProjectOverviewCardProps {
  project: DashboardProjectItem;
}

export function ProjectOverviewCard({ project }: ProjectOverviewCardProps) {
  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={SPRING_SNAPPY}
      className="group flex flex-col justify-between gap-4 rounded-xl border border-border bg-background/60 p-4 transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-xs"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RiFolder3Line className="size-4" aria-hidden="true" />
            </span>
            <h3 className="truncate font-heading text-sm font-semibold text-foreground">
              {project.title}
            </h3>
          </div>

          <span
            className={cn(
              "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
              project.status === "completed" && "bg-primary/12 text-primary",
              project.status === "planning" &&
                "bg-secondary text-secondary-foreground",
              project.status === "on_hold" && "bg-muted text-muted-foreground"
            )}
          >
            {STATUS_LABELS[project.status]}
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
          href={`/dashboard?project=${project.id}#projects`}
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
