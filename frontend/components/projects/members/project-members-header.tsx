"use client";

import { motion } from "motion/react";
import { RiSearchLine, RiUserAddLine } from "@remixicon/react";
import { SPRING_SNAPPY } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import type { ProjectRole } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export type MemberRoleFilter = "all" | ProjectRole;

const ROLE_FILTERS: { value: MemberRoleFilter; label: string }[] = [
  { value: "all", label: "All Roles" },
  { value: "project_owner", label: "Project Owner" },
  { value: "project_admin", label: "Project Admin" },
  { value: "member", label: "Member" },
];

interface ProjectMembersHeaderProps {
  projectName?: string;
  totalMembers: number;
  currentUserRole?: ProjectRole;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  roleFilter: MemberRoleFilter;
  onRoleFilterChange: (role: MemberRoleFilter) => void;
  onInviteClick?: () => void;
}

export function ProjectMembersHeader({
  projectName,
  totalMembers,
  currentUserRole,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  onInviteClick,
}: ProjectMembersHeaderProps) {
  const canInvite =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Project Members
            </h2>
            <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground">
              {totalMembers} {totalMembers === 1 ? "member" : "members"}
            </span>
          </div>
          {projectName && (
            <p className="mt-1 text-sm text-muted-foreground">
              Manage collaborators and access roles for{" "}
              <span className="font-medium text-foreground">{projectName}</span>
              .
            </p>
          )}
        </div>

        {canInvite && (
          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={SPRING_SNAPPY}
            className="shrink-0"
          >
            <Button
              type="button"
              size="default"
              onClick={onInviteClick}
              className="h-9 gap-2 px-3.5 text-xs font-medium shadow-xs"
            >
              <RiUserAddLine className="size-4" aria-hidden="true" />
              <span>Invite Members</span>
            </Button>
          </motion.div>
        )}
      </div>

      {/* Search & Role Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <RiSearchLine
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search members"
            placeholder="Search by username or email..."
            className="flex h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {ROLE_FILTERS.map((option) => {
            const isSelected = roleFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onRoleFilterChange(option.value)}
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-primary/30 bg-primary/12 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
