import * as React from "react";
import { InvitationSkeleton } from "@/components/projects/invitations/invitation-skeleton";
import { ProjectInvitationsPage } from "@/components/projects/invitations/project-invitations-page";

export const instant = false;

export default function ProjectInvitationsRoutePage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-6" aria-label="Loading project invitations">
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
          <InvitationSkeleton />
        </div>
      }
    >
      <ProjectInvitationsPage />
    </React.Suspense>
  );
}
