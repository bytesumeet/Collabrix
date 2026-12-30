"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiArrowLeftLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiFlagLine,
  RiFolder3Line,
  RiHistoryLine,
  RiTeamLine,
  RiUserAddLine,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/landing/motion-primitives";
import { InviteMemberDialog } from "@/components/projects/invitations/invite-member-dialog";
import { ProjectCompletionSuggestion } from "@/components/projects/project-completion-suggestion";
import {
  PROJECT_ROLE_LABELS,
  PROJECT_STATUS_LABELS,
} from "@/components/projects/project-card";
import { ProjectSettingsMenu } from "@/components/projects/project-settings-menu";
import { Button } from "@/components/ui/button";
import type { ProjectDetails, ProjectRole } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface ProjectHeaderProps {
  project: ProjectDetails;
  currentUserRole?: ProjectRole;
  onInviteClick?: () => void;
}

export function ProjectHeader({
  project,
  currentUserRole,
  onInviteClick,
}: ProjectHeaderProps) {
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [updateNotice, setUpdateNotice] = React.useState<string | null>(null);
  const canInvite =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";

  React.useEffect(() => {
    if (!updateNotice) return;
    const timer = window.setTimeout(() => {
      setUpdateNotice(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [updateNotice]);

  const handleInviteClick = () => {
    if (onInviteClick) {
      onInviteClick();
    } else {
      setInviteOpen(true);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      className="space-y-4"
    >
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <RiArrowLeftLine className="size-3.5" aria-hidden="true" />
        <span>Back to My Projects</span>
      </Link>

      <div className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6 shadow-2xs lg:flex-row lg:items-start">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <RiFolder3Line className="size-4.5" aria-hidden="true" />
            </span>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-card-foreground sm:text-3xl">
              {project.title}
            </h1>
            <span
              className={cn(
                "rounded-md px-2.5 py-0.5 text-xs font-medium",
                project.status === "completed" && "bg-primary/12 text-primary",
                project.status === "planning" &&
                  "bg-secondary text-secondary-foreground",
                project.status === "on_hold" && "bg-muted text-muted-foreground"
              )}
            >
              {PROJECT_STATUS_LABELS[project.status]}
            </span>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {project.description?.trim() || "No project description provided."}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <RiCalendarLine className="size-3.5" aria-hidden="true" />
              <span>Created {formatDate(project.createdAt)}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <RiFlagLine className="size-3.5" aria-hidden="true" />
              <span>
                Due {project.dueDate ? formatDate(project.dueDate) : "Not set"}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <RiHistoryLine className="size-3.5" aria-hidden="true" />
              <span>Last active {formatDate(project.lastActivityAt)}</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <RiTeamLine className="size-3.5" aria-hidden="true" />
              <span>
                {project.members.length}{" "}
                {project.members.length === 1 ? "member" : "members"}
              </span>
            </span>

            {currentUserRole && (
              <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                Role: {PROJECT_ROLE_LABELS[currentUserRole]}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
          {canInvite && (
            <motion.div
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
            >
              <Button
                type="button"
                size="default"
                onClick={handleInviteClick}
                className="h-9 gap-2 px-3.5 text-xs font-medium shadow-xs"
              >
                <RiUserAddLine className="size-4" aria-hidden="true" />
                <span>Invite Members</span>
              </Button>
            </motion.div>
          )}

          <ProjectSettingsMenu projectId={project.id} />
        </div>
      </div>

      {updateNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/8 px-4 py-2.5 text-xs font-medium text-foreground"
        >
          <div className="flex items-center gap-2">
            <RiCheckboxCircleLine
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{updateNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setUpdateNotice(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
          >
            <RiCloseLine className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <ProjectCompletionSuggestion
        project={project}
        currentUserRole={currentUserRole}
        onCompleted={(title) =>
          setUpdateNotice(`Project "${title}" marked as Completed.`)
        }
      />

      {canInvite && !onInviteClick && (
        <InviteMemberDialog
          projectId={project.id}
          projectTitle={project.title}
          open={inviteOpen}
          onOpenChange={setInviteOpen}
        />
      )}
    </motion.section>
  );
}
