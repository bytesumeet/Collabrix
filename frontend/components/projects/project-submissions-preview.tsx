"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiArrowRightLine,
  RiCheckboxCircleFill,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiFileTextLine,
  RiLockLine,
  RiTimeLine,
} from "@remixicon/react";
import { fadeUpVariants } from "@/components/landing/motion-primitives";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskSubmissionStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

type SubmissionFilter = "all" | TaskSubmissionStatus;

const SUBMISSION_META: Record<
  TaskSubmissionStatus,
  {
    label: string;
    className: string;
    Icon: typeof RiTimeLine;
  }
> = {
  pending_review: {
    label: "Pending Review",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    Icon: RiTimeLine,
  },
  changes_requested: {
    label: "Changes Requested",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    Icon: RiErrorWarningLine,
  },
  approved: {
    label: "Approved",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    Icon: RiCheckDoubleLine,
  },
};

interface ProjectSubmissionsPreviewProps {
  projectId: string;
  members: ProjectMemberItem[];
  tasks?: ProjectTaskItem[];
  isPending: boolean;
}

export function ProjectSubmissionsPreview({
  projectId,
  members,
  tasks,
  isPending,
}: ProjectSubmissionsPreviewProps) {
  const [filter, setFilter] = React.useState<SubmissionFilter>("all");
  const memberMap = React.useMemo(
    () => new Map(members.map((m) => [m.userId, m.username])),
    [members]
  );

  const tasksWithSubmissions = React.useMemo(
    () => (tasks ?? []).filter((task) => Boolean(task.latestSubmissionStatus)),
    [tasks]
  );

  const filtered = React.useMemo(() => {
    if (filter === "all") return tasksWithSubmissions.slice(0, 4);
    return tasksWithSubmissions
      .filter((task) => task.latestSubmissionStatus === filter)
      .slice(0, 4);
  }, [tasksWithSubmissions, filter]);

  return (
    <motion.section
      variants={fadeUpVariants}
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiFileTextLine className="size-4" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-base font-semibold text-card-foreground">
            Work Submissions
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter work submissions"
          className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[10px]"
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "pending_review", label: "Pending" },
              { id: "changes_requested", label: "Changes" },
              { id: "approved", label: "Approved" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-md px-2 py-1 font-medium transition-colors",
                filter === tab.id
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {isPending ? (
          <div className="space-y-2.5">
            <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <RiFileTextLine className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
              No work submissions yet
            </h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Open a task to submit work or review pending submissions.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filtered.map((task) => {
              const status = task.latestSubmissionStatus!;
              const meta = SUBMISSION_META[status];
              const Icon = meta.Icon;
              const assignee = task.assignedTo
                ? memberMap.get(task.assignedTo)
                : undefined;

              return (
                <li key={task.id}>
                  <Link
                    href={`/projects/${projectId}/tasks/${task.id}#work-submissions`}
                    className="group block rounded-xl border border-border/80 bg-background/60 p-3.5 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                          {task.title}
                        </p>
                        {assignee && (
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            @{assignee}
                          </p>
                        )}
                      </div>

                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                          meta.className
                        )}
                      >
                        <Icon className="size-3" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2 text-[11px]">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-mono",
                          status === "approved"
                            ? "text-primary"
                            : "text-muted-foreground"
                        )}
                      >
                        {status === "approved" ? (
                          <>
                            <RiCheckboxCircleFill className="size-3.5" />
                            <span>Completion Unlocked</span>
                          </>
                        ) : (
                          <>
                            <RiLockLine className="size-3.5" />
                            <span>Requires Approval</span>
                          </>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <span>Review</span>
                        <RiArrowRightLine className="size-3" />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </motion.section>
  );
}
