import * as React from "react";
import { MembersTableSkeleton } from "@/components/projects/members/members-table-skeleton";
import { ProjectMembersPage } from "@/components/projects/members/project-members-page";

export const instant = false;

export default function ProjectMembersRoutePage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading project members">
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
          <MembersTableSkeleton />
        </div>
      }
    >
      <ProjectMembersPage />
    </React.Suspense>
  );
}
