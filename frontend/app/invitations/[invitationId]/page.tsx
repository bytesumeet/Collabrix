import * as React from "react";
import { InvitationResponsePage } from "@/components/projects/invitations/invitation-response-page";

export const instant = false;

export default function InvitationResponseRoutePage() {
  return (
    <React.Suspense fallback={null}>
      <InvitationResponsePage />
    </React.Suspense>
  );
}
