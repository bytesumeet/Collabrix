import * as React from "react";
import { ProjectDetailsView } from "@/components/projects/project-details-view";

export const instant = false;

export default function ProjectDetailsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading project">
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/70" />
        </div>
      }
    >
      <ProjectDetailsView />
    </React.Suspense>
  );
}
