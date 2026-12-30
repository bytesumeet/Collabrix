"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  RiAddLine,
  RiAlertLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiFolder3Line,
  RiFolderOpenLine,
  RiHistoryLine,
  RiRefreshLine,
  RiTaskLine,
} from "@remixicon/react";
import {
  SPRING_SNAPPY,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { ActivityFeedList } from "@/components/activity/activity-feed-list";
import { AssignedTaskCard } from "@/components/dashboard/assigned-task-card";
import { ProjectOverviewCard } from "@/components/dashboard/project-overview-card";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useDashboardOverview, useUserProjects } from "@/hooks/use-dashboard";

export function DashboardOverview() {
  const { data: user } = useCurrentUser();
  const dashboardQuery = useDashboardOverview(Boolean(user));
  const projectsQuery = useUserProjects(Boolean(user));
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [createdNotice, setCreatedNotice] = React.useState<string | null>(null);

  const overview = dashboardQuery.data?.overview;
  const recentProjects = dashboardQuery.data?.recentProjects ?? [];
  const recentTasks = dashboardQuery.data?.recentTasks ?? [];
  const recentActivity = dashboardQuery.data?.recentActivity ?? [];

  const activeProjectsCount = projectsQuery.data
    ? projectsQuery.data.filter((project) => project.status !== "completed")
        .length
    : null;

  const statCards = [
    {
      label: "Total Projects",
      value: overview ? String(overview.totalProjects) : "—",
      icon: RiFolder3Line,
      isLoading: dashboardQuery.isPending,
      isUnavailable: dashboardQuery.isError,
    },
    {
      label: "Active Projects",
      value:
        activeProjectsCount !== null ? String(activeProjectsCount) : "—",
      icon: RiFolderOpenLine,
      isLoading: projectsQuery.isPending,
      isUnavailable: projectsQuery.isError,
    },
    {
      label: "Assigned Tasks",
      value: overview ? String(overview.totalTasks) : "—",
      icon: RiTaskLine,
      isLoading: dashboardQuery.isPending,
      isUnavailable: dashboardQuery.isError,
    },
    {
      label: "Completed Tasks",
      value: overview ? String(overview.tasksByStatus.completed) : "—",
      icon: RiCheckboxCircleLine,
      isLoading: dashboardQuery.isPending,
      isUnavailable: dashboardQuery.isError,
    },
  ];

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Welcome Section */}
      <motion.section
        variants={fadeUpVariants}
        className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-center"
      >
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            Workspace Overview
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Welcome back{user?.username ? `, ${user.username}` : ""}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Track your projects, stay on top of assigned tasks, and keep your
            team moving forward.
          </p>
        </div>

        <motion.div
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          transition={SPRING_SNAPPY}
          className="shrink-0"
        >
          <Button
            type="button"
            size="lg"
            onClick={() => setCreateDialogOpen(true)}
            className="h-10 gap-2 px-4 text-sm font-medium shadow-xs"
          >
            <RiAddLine className="size-4" aria-hidden="true" />
            <span>Create Project</span>
          </Button>
        </motion.div>
      </motion.section>

      {createdNotice && (
        <motion.div
          role="status"
          variants={fadeUpVariants}
          className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground"
        >
          <div className="flex items-center gap-2">
            <RiCheckboxCircleLine
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{createdNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setCreatedNotice(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RiCloseLine className="size-3.5" aria-hidden="true" />
          </button>
        </motion.div>
      )}

      {/* Error Banner if Dashboard Overview fails */}
      {dashboardQuery.isError && (
        <motion.div
          variants={fadeUpVariants}
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Unable to load dashboard overview from the server. Please try
              again.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              void dashboardQuery.refetch();
              void projectsQuery.refetch();
            }}
            className="gap-1.5 border-destructive/30 bg-background text-foreground hover:bg-muted"
          >
            <RiRefreshLine className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </motion.div>
      )}

      {/* Overview Stat Cards */}
      <motion.section
        aria-label="Overview statistics"
        variants={staggerContainerVariants}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              variants={fadeUpVariants}
              whileHover={{ y: -2 }}
              transition={SPRING_SNAPPY}
              className="rounded-2xl border border-border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </span>
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3">
                {card.isLoading ? (
                  <div className="h-8 w-16 animate-pulse rounded-md bg-muted" />
                ) : (
                  <p className="font-heading text-2xl font-semibold tracking-tight text-card-foreground">
                    {card.value}
                  </p>
                )}
                {card.isUnavailable && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Unavailable
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </motion.section>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* My Projects */}
        <motion.section
          id="projects"
          variants={fadeUpVariants}
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <RiFolder3Line className="size-4" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                My Projects
              </h2>
            </div>
            {overview && (
              <span className="font-mono text-xs text-muted-foreground">
                {overview.totalProjects} total
              </span>
            )}
          </div>

          <div className="mt-5">
            {dashboardQuery.isPending ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-36 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-36 animate-pulse rounded-xl bg-muted/60" />
              </div>
            ) : dashboardQuery.isError ? (
              <div className="rounded-xl border border-border bg-background/60 p-6 text-center text-xs text-muted-foreground">
                Failed to load projects. Use the retry button above.
              </div>
            ) : recentProjects.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {recentProjects.map((project) => (
                  <ProjectOverviewCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-12 text-center">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <RiFolder3Line className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
                  No projects yet
                </h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  You are not a member of any projects yet. Create a new project
                  to get started.
                </p>
              </div>
            )}
          </div>
        </motion.section>

        {/* Recent Activity */}
        <motion.section
          variants={fadeUpVariants}
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <RiHistoryLine className="size-4" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                Recent Activity
              </h2>
            </div>
            {!dashboardQuery.isPending && !dashboardQuery.isError && (
              <span className="font-mono text-xs text-muted-foreground">
                {recentActivity.length}{" "}
                {recentActivity.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>

          <div className="mt-5">
            {dashboardQuery.isPending ? (
              <div className="space-y-2.5" aria-label="Loading recent activity">
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
              </div>
            ) : dashboardQuery.isError ? (
              <div className="rounded-xl border border-border bg-background/60 p-6 text-center text-xs text-muted-foreground">
                Failed to load recent activity. Use the retry button above.
              </div>
            ) : recentActivity.length > 0 ? (
              <div className="max-h-96 overflow-y-auto pr-1">
                <ActivityFeedList items={recentActivity} showProject />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-12 text-center">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <RiHistoryLine className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
                  No recent activity yet
                </h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Task creation, updates, and submission events across your
                  projects will appear here.
                </p>
              </div>
            )}
          </div>
        </motion.section>

        {/* My Assigned Tasks */}
        <motion.section
          id="tasks"
          variants={fadeUpVariants}
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs lg:col-span-12"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <RiTaskLine className="size-4" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                My Assigned Tasks
              </h2>
            </div>
            {overview && (
              <span className="font-mono text-xs text-muted-foreground">
                {overview.totalTasks} assigned
              </span>
            )}
          </div>

          <div className="mt-5">
            {dashboardQuery.isPending ? (
              <div className="space-y-2.5">
                <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-16 animate-pulse rounded-xl bg-muted/60" />
              </div>
            ) : dashboardQuery.isError ? (
              <div className="rounded-xl border border-border bg-background/60 p-6 text-center text-xs text-muted-foreground">
                Failed to load assigned tasks. Use the retry button above.
              </div>
            ) : recentTasks.length > 0 ? (
              <div className="space-y-2.5">
                {recentTasks.map((task) => (
                  <AssignedTaskCard key={task.id} task={task} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-12 text-center">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <RiTaskLine className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
                  No assigned tasks
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                  You currently have no tasks assigned to you across your
                  projects.
                </p>
              </div>
            )}
          </div>
        </motion.section>
      </div>

      <CreateProjectDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={(title) =>
          setCreatedNotice(`Project "${title}" created successfully.`)
        }
      />
    </motion.div>
  );
}
