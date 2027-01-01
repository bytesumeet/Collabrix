import * as React from "react";
import { IncomingInvitationsView } from "@/components/invitations/incoming-invitations-view";
import { InvitationSkeleton } from "@/components/projects/invitations/invitation-skeleton";

export default function InvitationsPage() {
  return (
    <React.Suspense fallback={<InvitationSkeleton rows={3} />}>
      <IncomingInvitationsView />
    </React.Suspense>
  );
}
