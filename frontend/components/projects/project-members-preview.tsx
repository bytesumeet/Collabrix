"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { RiArrowRightLine, RiTeamLine } from "@remixicon/react";
import { fadeUpVariants } from "@/components/landing/motion-primitives";
import { PROJECT_ROLE_LABELS } from "@/components/projects/project-card";
import { buttonVariants } from "@/components/ui/button";
import type { ProjectMemberItem } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function getInitials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "CL").toUpperCase();
}

interface ProjectMembersPreviewProps {
  projectId: string;
  members: ProjectMemberItem[];
}

export function ProjectMembersPreview({
  projectId,
  members,
}: ProjectMembersPreviewProps) {
  const previewMembers = members.slice(0, 5);

  return (
    <motion.section
      variants={fadeUpVariants}
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiTeamLine className="size-4" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-base font-semibold text-card-foreground">
            Members
          </h2>
        </div>

        <Link
          href={`/projects/${projectId}/members`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "xs" }),
            "gap-1 text-xs text-primary hover:text-primary"
          )}
        >
          <span>View all ({members.length})</span>
          <RiArrowRightLine className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {previewMembers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-6 text-center text-xs text-muted-foreground">
          No project members found.
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {previewMembers.map((member) => (
            <li
              key={member.userId}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[11px] font-semibold text-secondary-foreground">
                  {getInitials(member.username)}
                </span>
                <span className="truncate text-xs font-medium text-foreground">
                  @{member.username}
                </span>
              </div>
              <span className="shrink-0 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                {PROJECT_ROLE_LABELS[member.role]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}
