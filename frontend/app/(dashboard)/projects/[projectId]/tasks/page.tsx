import * as React from "react";
import { ProjectTasksPage } from "@/components/projects/tasks/project-tasks-page";
import { TaskSkeleton } from "@/components/projects/tasks/task-skeleton";

export const instant = false;

export default function ProjectTasksRoutePage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading project tasks">
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
          <TaskSkeleton />
        </div>
      }
    >
      <ProjectTasksPage />
    </React.Suspense>
  );
}
