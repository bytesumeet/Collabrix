import type { InvitationStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
  revoked: "Revoked",
};

interface InvitationStatusBadgeProps {
  status: InvitationStatus;
  className?: string;
}

export function InvitationStatusBadge({
  status,
  className,
}: InvitationStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium",
        status === "pending" &&
          "border-primary/30 bg-primary/12 text-primary",
        status === "accepted" &&
          "border-border bg-secondary text-secondary-foreground",
        (status === "rejected" || status === "revoked") &&
          "border-destructive/30 bg-destructive/10 text-destructive",
        status === "expired" &&
          "border-border bg-muted text-muted-foreground",
        className
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
