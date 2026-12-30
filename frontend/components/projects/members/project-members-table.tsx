"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { ProjectMemberRow } from "@/components/projects/members/project-member-row";
import type { ProjectMemberDetail, ProjectRole } from "@/types/dashboard";

interface ProjectMembersTableProps {
  members: ProjectMemberDetail[];
  currentUserId?: string;
  currentUserRole?: ProjectRole;
  onChangeRole: (member: ProjectMemberDetail) => void;
  onRemoveMember: (member: ProjectMemberDetail) => void;
}

export function ProjectMembersTable({
  members,
  currentUserId,
  currentUserRole,
  onChangeRole,
  onRemoveMember,
}: ProjectMembersTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              <th scope="col" className="px-4 py-3 font-mono">
                Member
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-mono sm:table-cell"
              >
                Email
              </th>
              <th scope="col" className="px-4 py-3 font-mono">
                Role
              </th>
              <th
                scope="col"
                className="hidden px-4 py-3 font-mono md:table-cell"
              >
                Joined
              </th>
              <th scope="col" className="px-4 py-3 text-right font-mono">
                Actions
              </th>
            </tr>
          </thead>

          <motion.tbody
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {members.map((member) => (
              <ProjectMemberRow
                key={member.id}
                member={member}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                onChangeRole={onChangeRole}
                onRemoveMember={onRemoveMember}
              />
            ))}
          </motion.tbody>
        </table>
      </div>
    </div>
  );
}
