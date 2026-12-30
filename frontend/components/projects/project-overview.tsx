"use client";

import { motion } from "motion/react";
import { RiHistoryLine } from "@remixicon/react";
import {
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { ProjectInformationCard } from "@/components/projects/project-information-card";
import { ProjectMembersPreview } from "@/components/projects/project-members-preview";
import { ProjectTasksPreview } from "@/components/projects/project-tasks-preview";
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

        {/* Project Activity (unavailable until backend endpoint exists) */}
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
            <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              Unavailable
            </span>
          </div>

          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <RiHistoryLine className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-heading text-sm font-semibold text-foreground">
              No activity endpoint available
            </h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Project activity logs are not yet supported by the backend API.
            </p>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
