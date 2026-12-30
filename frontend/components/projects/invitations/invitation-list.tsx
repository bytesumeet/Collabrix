"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { RiArrowRightLine } from "@remixicon/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { InvitationCard } from "@/components/projects/invitations/invitation-card";
import { buttonVariants } from "@/components/ui/button";
import type { MyPendingInvitationItem } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface InvitationListProps {
  invitations: MyPendingInvitationItem[];
}

export function InvitationList({ invitations }: InvitationListProps) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-3"
    >
      {invitations.map((invitation) => (
        <InvitationCard
          key={invitation.id}
          invitation={invitation}
          actions={
            <Link
              href={`/invitations/${invitation.id}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 text-xs"
              )}
            >
              <span>Respond</span>
              <RiArrowRightLine className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />
      ))}
    </motion.div>
  );
}
