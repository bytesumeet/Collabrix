"use client";

import { motion } from "motion/react";
import { RiAlertLine, RiHistoryLine, RiRefreshLine } from "@remixicon/react";
import { ActivityFeedList } from "@/components/activity/activity-feed-list";
import {
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { ProjectInformationCard } from "@/components/projects/project-information-card";
import { ProjectMembersPreview } from "@/components/projects/project-members-preview";
import { ProjectTasksPreview } from "@/components/projects/project-tasks-preview";
import { Button } from "@/components/ui/button";
import { useProjectActivity } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import type {
  ProjectDetails,
  ProjectRole,
  ProjectTaskItem,
} from "@/types/dashboard";

interface ProjectOverviewProps {
  project: ProjectDetails;
  currentUserRole?: ProjectRole;
  tasks?: ProjectTaskItem[];
  tasksPending: boolean;
  tasksError: boolean;
}

export function ProjectOverview({
  project,
  currentUserRole,
  tasks,
  tasksPending,
  tasksError,
}: ProjectOverviewProps) {
  const activityQuery = useProjectActivity(project.id);
  const activities = activityQuery.data ?? [];
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="grid gap-6 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-7">
        <ProjectInformationCard
          project={project}
          currentUserRole={currentUserRole}
          tasks={tasks}
          tasksPending={tasksPending}
          tasksError={tasksError}
        />

        <ProjectTasksPreview
          projectId={project.id}
          members={project.members}
          tasks={tasks}
          isPending={tasksPending}
          isError={tasksError}
        />
      </div>

      <div className="space-y-6 lg:col-span-5">
        <ProjectMembersPreview
          projectId={project.id}
          members={project.members}
        />

        {/* Project Activity */}
        <motion.section
          variants={fadeUpVariants}
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <RiHistoryLine className="size-4" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                Project Activity
              </h2>
            </div>
            {!activityQuery.isPending && !activityQuery.isError && (
              <span className="font-mono text-xs text-muted-foreground">
                {activities.length}{" "}
                {activities.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>

          <div className="mt-4">
            {activityQuery.isPending ? (
              <div className="space-y-2.5" aria-label="Loading project activity">
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
              </div>
            ) : activityQuery.isError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
              >
                <div className="flex items-center gap-2">
                  <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {activityQuery.error instanceof ApiClientError
                      ? activityQuery.error.message
                      : "Unable to load project activity."}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => void activityQuery.refetch()}
                  className="gap-1.5 border-destructive/30 bg-background text-foreground"
                >
                  <RiRefreshLine className="size-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <RiHistoryLine className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
                  No project activity yet
                </h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Task creation, updates, and submission events will appear here.
                </p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto pr-1">
                <ActivityFeedList items={activities} />
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
