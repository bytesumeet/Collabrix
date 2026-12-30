import * as React from "react";
import { TaskDetailsView } from "@/components/projects/tasks/task-details-view";

export const instant = false;

export default function ProjectTaskDetailsRoutePage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading task details">
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/70" />
        </div>
      }
    >
      <TaskDetailsView />
    </React.Suspense>
  );
}
