"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { ProjectInformationCard } from "@/components/projects/project-information-card";
import { ProjectMembersPreview } from "@/components/projects/project-members-preview";
import { ProjectSubmissionsPreview } from "@/components/projects/project-submissions-preview";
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
        <ProjectTasksPreview
          projectId={project.id}
          members={project.members}
          tasks={tasks}
          isPending={tasksPending}
          isError={tasksError}
        />

        <ProjectMembersPreview
          projectId={project.id}
          members={project.members}
        />
      </div>

      <div className="space-y-6 lg:col-span-5">
        <ProjectSubmissionsPreview
          projectId={project.id}
          members={project.members}
          tasks={tasks}
          isPending={tasksPending}
        />
      </div>

      <div className="lg:col-span-12">
        <ProjectInformationCard
          project={project}
          currentUserRole={currentUserRole}
          tasks={tasks}
          tasksPending={tasksPending}
          tasksError={tasksError}
        />
      </div>
    </motion.div>
  );
}
