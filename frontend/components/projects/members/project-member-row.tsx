"use client";

import { motion } from "motion/react";
import { fadeUpVariants } from "@/components/landing/motion-primitives";
import { MemberActionsMenu } from "@/components/projects/members/member-actions-menu";
import { ProjectRoleBadge } from "@/components/projects/members/project-role-badge";
import type { ProjectMemberDetail, ProjectRole } from "@/types/dashboard";

function getInitials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "CL").toUpperCase();
}

function formatJoinedDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface ProjectMemberRowProps {
  member: ProjectMemberDetail;
  currentUserId?: string;
  currentUserRole?: ProjectRole;
  onChangeRole: (member: ProjectMemberDetail) => void;
  onRemoveMember: (member: ProjectMemberDetail) => void;
}

export function ProjectMemberRow({
  member,
  currentUserId,
  currentUserRole,
  onChangeRole,
  onRemoveMember,
}: ProjectMemberRowProps) {
  const isSelf = member.user.id === currentUserId;

  return (
    <motion.tr
      variants={fadeUpVariants}
      className="border-b border-border/70 transition-colors last:border-b-0 hover:bg-muted/40"
    >
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-secondary-foreground">
            {getInitials(member.user.username)}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium text-foreground">
                @{member.user.username}
              </span>
              {isSelf && (
                <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                  you
                </span>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground sm:hidden">
              {member.user.email}
            </p>
          </div>
        </div>
      </td>

      <td className="hidden px-4 py-3.5 text-xs text-muted-foreground sm:table-cell">
        {member.user.email}
      </td>

      <td className="px-4 py-3.5">
        <ProjectRoleBadge role={member.role} />
      </td>

      <td className="hidden px-4 py-3.5 font-mono text-xs text-muted-foreground md:table-cell">
        {formatJoinedDate(member.createdAt)}
      </td>

      <td className="px-4 py-3.5 text-right">
        <MemberActionsMenu
          member={member}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
          onChangeRole={onChangeRole}
          onRemoveMember={onRemoveMember}
        />
      </td>
    </motion.tr>
  );
}
