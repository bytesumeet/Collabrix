"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  RiAlarmWarningLine,
  RiAlertLine,
  RiArrowLeftLine,
  RiBarChartBoxLine,
  RiCalendarEventLine,
  RiCheckDoubleLine,
  RiFileTextLine,
  RiLockLine,
  RiRefreshLine,
  RiTaskLine,
  RiTeamLine,
  RiTimeLine,
} from "@remixicon/react";
import dynamic from "next/dynamic";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";

const StatusDonutChart = dynamic(
  () =>
    import("@/components/projects/insights/project-insights-charts").then(
      (mod) => mod.StatusDonutChart
    ),
  {
    loading: () => (
      <div className="h-48 animate-pulse rounded-xl bg-muted/50" />
    ),
  }
);

const PriorityBarChart = dynamic(
  () =>
    import("@/components/projects/insights/project-insights-charts").then(
      (mod) => mod.PriorityBarChart
    ),
  {
    loading: () => (
      <div className="h-48 animate-pulse rounded-xl bg-muted/50" />
    ),
  }
);

const TeamWorkloadChart = dynamic(
  () =>
    import("@/components/projects/insights/project-insights-charts").then(
      (mod) => mod.TeamWorkloadChart
    ),
  {
    loading: () => (
      <div className="h-36 animate-pulse rounded-xl bg-muted/50" />
    ),
  }
);
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { TaskStatusBadge } from "@/components/projects/tasks/task-status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProjectDetails, useProjectInsights } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import type { InsightsRange } from "@/types/dashboard";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS: { value: InsightsRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function ProjectInsightsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;

  const [range, setRange] = React.useState<InsightsRange>("all");

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const insightsQuery = useProjectInsights(
    projectId,
    range,
    projectQuery.isSuccess
  );

  React.useEffect(() => {
    const err = projectQuery.error ?? insightsQuery.error;
    if (err instanceof ApiClientError && err.statusCode === 401) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, insightsQuery.error, router]);

  if (projectQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading project insights">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-28 animate-pulse rounded-2xl bg-card/70" />
          <div className="h-28 animate-pulse rounded-2xl bg-card/70" />
          <div className="h-28 animate-pulse rounded-2xl bg-card/70" />
        </div>
      </div>
    );
  }

  if (projectQuery.isError) {
    const err = projectQuery.error;
    const statusCode = err instanceof ApiClientError ? err.statusCode : 500;

    if (statusCode === 403) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RiLockLine className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
            Access Denied
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            You are not a member of this project and cannot view its insights.
          </p>
          <Link
            href="/projects"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <RiAlertLine className="size-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
          {statusCode === 404 ? "Project Not Found" : "Unable to Load Insights"}
        </h1>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {err instanceof ApiClientError
            ? err.message
            : "Something went wrong while loading this project."}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => void projectQuery.refetch()}
            className="gap-2"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Link
            href="/projects"
            className={buttonVariants({ variant: "ghost" })}
          >
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const project = projectQuery.data;
  const currentUserRole = project.members.find(
    (m) => m.userId === currentUser?.id
  )?.role;
  const insights = insightsQuery.data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
      className="space-y-6"
    >
      <ProjectHeader project={project} currentUserRole={currentUserRole} />
      <ProjectNavigation projectId={project.id} activeTab="insights" />

      {/* Insights Header & Date Range Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-semibold text-foreground">
            Project Insights
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Overview, deadlines, and team workload reflect current project
            state; task distribution and submission metrics respect the selected
            date range.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Insights date range"
          className="inline-flex self-start rounded-xl border border-border bg-card p-1"
        >
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={range === option.value}
              onClick={() => setRange(option.value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                range === option.value
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {insightsQuery.isPending ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-56 animate-pulse rounded-2xl border border-border bg-card/60" />
          <div className="h-56 animate-pulse rounded-2xl border border-border bg-card/60" />
          <div className="h-56 animate-pulse rounded-2xl border border-border bg-card/60" />
          <div className="h-56 animate-pulse rounded-2xl border border-border bg-card/60" />
        </div>
      ) : insightsQuery.isError || !insights ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            Unable to load project analytics.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void insightsQuery.refetch()}
            className="mt-4 gap-2"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Project Overview KPIs */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <RiBarChartBoxLine className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-heading text-sm font-semibold text-card-foreground">
                    Project Overview
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Current task progress across the project
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-semibold text-primary">
                {insights.overview.completionPercentage}% complete
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                style={{ width: `${insights.overview.completionPercentage}%` }}
                className="h-full rounded-full bg-primary transition-all duration-300"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Total Tasks
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-foreground">
                  {insights.overview.totalTasks}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Completed
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-primary">
                  {insights.overview.completedTasks}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                <p className="font-mono text-[11px] text-muted-foreground">
                  In Progress
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-foreground">
                  {insights.overview.inProgressTasks}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Not Started
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-foreground">
                  {insights.overview.todoTasks}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Overdue
                </p>
                <p
                  className={cn(
                    "mt-1 font-heading text-xl font-bold",
                    insights.overview.overdueTasks > 0
                      ? "text-destructive"
                      : "text-foreground"
                  )}
                >
                  {insights.overview.overdueTasks}
                </p>
              </div>
            </div>
          </section>

          {/* Task Distribution Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RiTaskLine
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-semibold text-card-foreground">
                    Status Distribution
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {insights.taskDistribution.completedVsIncomplete.completed}{" "}
                  done /{" "}
                  {insights.taskDistribution.completedVsIncomplete.incomplete}{" "}
                  open
                </span>
              </div>

              <StatusDonutChart
                byStatus={insights.taskDistribution.byStatus}
                totalInRange={insights.taskDistribution.totalInRange}
              />
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-semibold text-card-foreground">
                  Priority Distribution
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {RANGE_OPTIONS.find((r) => r.value === range)?.label}
                </span>
              </div>

              <PriorityBarChart
                byPriority={insights.taskDistribution.byPriority}
                totalInRange={insights.taskDistribution.totalInRange}
              />
            </section>
          </div>

          {/* Deadlines & Submissions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
              <div className="mb-4 flex items-center gap-2">
                <RiCalendarEventLine
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <h3 className="font-heading text-sm font-semibold text-card-foreground">
                  Deadline Insights
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <RiAlarmWarningLine
                      className="size-3.5 text-destructive"
                      aria-hidden="true"
                    />
                    <span>Overdue</span>
                  </div>
                  <p className="mt-1 font-heading text-lg font-bold text-foreground">
                    {insights.deadlines.overdue}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <RiTimeLine
                      className="size-3.5 text-amber-500"
                      aria-hidden="true"
                    />
                    <span>Due Today</span>
                  </div>
                  <p className="mt-1 font-heading text-lg font-bold text-foreground">
                    {insights.deadlines.dueToday}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <RiCalendarEventLine
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>Next 7 Days</span>
                  </div>
                  <p className="mt-1 font-heading text-lg font-bold text-foreground">
                    {insights.deadlines.dueNext7Days}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 font-mono text-[11px] font-medium text-muted-foreground uppercase">
                  Upcoming Deadlines
                </p>
                {insights.deadlines.upcomingTasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
                    No upcoming task deadlines.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {insights.deadlines.upcomingTasks.map((task) => (
                      <li key={task.id}>
                        <Link
                          href={`/projects/${project.id}/tasks/${task.id}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/50 px-3 py-2 text-xs transition-colors hover:border-primary/40 hover:bg-muted/40"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {task.title}
                            </p>
                            <p className="font-mono text-[10px] text-muted-foreground">
                              Due {formatShortDate(task.dueDate)}
                              {task.assigneeUsername
                                ? ` · @${task.assigneeUsername}`
                                : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <TaskPriorityBadge priority={task.priority} />
                            <TaskStatusBadge status={task.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RiFileTextLine
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-semibold text-card-foreground">
                    Submission Insights
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {RANGE_OPTIONS.find((r) => r.value === range)?.label}
                </span>
              </div>

              {insights.submissions.total === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
                  No work submissions recorded in this date range.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Total Submissions
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-foreground">
                      {insights.submissions.total}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Pending Review
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-amber-600 dark:text-amber-400">
                      {insights.submissions.pendingReview}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                    <div className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                      <RiCheckDoubleLine
                        className="size-3.5 text-emerald-500"
                        aria-hidden="true"
                      />
                      <span>Approved</span>
                    </div>
                    <p className="mt-1 font-heading text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      {insights.submissions.approved}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Changes Requested
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-destructive">
                      {insights.submissions.changesRequested}
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Team Workload */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RiTeamLine
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <h3 className="font-heading text-sm font-semibold text-card-foreground">
                  Team Workload
                </h3>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                Current task distribution by assignee
              </span>
            </div>

            <TeamWorkloadChart workload={insights.teamWorkload} />
          </section>
        </div>
      )}
    </motion.div>
  );
}
