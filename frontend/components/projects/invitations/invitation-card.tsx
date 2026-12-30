"use client";

import { motion } from "motion/react";
import {
  RiCalendarLine,
  RiMailLine,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import {
  SPRING_SNAPPY,
  fadeUpVariants,
} from "@/components/landing/motion-primitives";
import { InvitationStatusBadge } from "@/components/projects/invitations/invitation-status-badge";
import type { MyPendingInvitationItem } from "@/types/dashboard";

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface InvitationCardProps {
  invitation: MyPendingInvitationItem;
  actions?: React.ReactNode;
}

export function InvitationCard({ invitation, actions }: InvitationCardProps) {
  return (
    <motion.article
      variants={fadeUpVariants}
      whileHover={{ y: -1.5 }}
      transition={SPRING_SNAPPY}
      className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-xs sm:flex-row sm:items-center"
    >
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiMailLine className="size-4" aria-hidden="true" />
          </span>
          <h3 className="truncate font-heading text-base font-semibold text-card-foreground">
            {invitation.project.title}
          </h3>
          <InvitationStatusBadge status={invitation.status} />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <RiUserLine className="size-3.5" aria-hidden="true" />
            <span>
              Invited by{" "}
              <span className="font-mono font-medium text-foreground">
                @{invitation.invitedBy.username}
              </span>
            </span>
          </span>

          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
            <RiCalendarLine className="size-3.5" aria-hidden="true" />
            <span>Sent {formatDate(invitation.createdAt)}</span>
          </span>

          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
            <RiTimeLine className="size-3.5" aria-hidden="true" />
            <span>Expires {formatDate(invitation.expiresAt)}</span>
          </span>
        </div>
      </div>

      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </motion.article>
  );
}
