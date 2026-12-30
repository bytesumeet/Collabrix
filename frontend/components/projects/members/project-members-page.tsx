"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiLockLine,
  RiRefreshLine,
  RiSearchLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { PROJECT_ROLE_LABELS } from "@/components/projects/project-card";
import { InviteMemberDialog } from "@/components/projects/invitations/invite-member-dialog";
import { ChangeMemberRoleDialog } from "@/components/projects/members/change-member-role-dialog";
import { MembersEmptyState } from "@/components/projects/members/members-empty-state";
import { MembersTableSkeleton } from "@/components/projects/members/members-table-skeleton";
import {
  ProjectMembersHeader,
  type MemberRoleFilter,
} from "@/components/projects/members/project-members-header";
import { ProjectMembersTable } from "@/components/projects/members/project-members-table";
import { RemoveMemberDialog } from "@/components/projects/members/remove-member-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProjectDetails, useProjectMembers } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import type { ProjectMemberDetail } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export function ProjectMembersPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const membersQuery = useProjectMembers(projectId, projectQuery.isSuccess);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<MemberRoleFilter>("all");
  const [roleTarget, setRoleTarget] =
    React.useState<ProjectMemberDetail | null>(null);
  const [removeTarget, setRemoveTarget] =
    React.useState<ProjectMemberDetail | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [statusNotice, setStatusNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    const err = projectQuery.error ?? membersQuery.error;
    if (err instanceof ApiClientError && err.statusCode === 401) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, membersQuery.error, router]);

  const filteredMembers = React.useMemo(() => {
    const members = membersQuery.data ?? [];
    const normalized = searchQuery.trim().toLowerCase();

    return members.filter((member) => {
      const matchesRole =
        roleFilter === "all" || member.role === roleFilter;
      const matchesSearch =
        !normalized ||
        member.user.username.toLowerCase().includes(normalized) ||
        member.user.email.toLowerCase().includes(normalized);
      return matchesRole && matchesSearch;
    });
  }, [membersQuery.data, searchQuery, roleFilter]);

  if (projectQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading project members page">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <div className="h-10 w-80 animate-pulse rounded-lg bg-muted/70" />
        <MembersTableSkeleton />
      </div>
    );
  }

  if (projectQuery.isError) {
    const err = projectQuery.error;
    const statusCode = err instanceof ApiClientError ? err.statusCode : 500;

    if (statusCode === 403) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RiLockLine className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
            Access Denied
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {err instanceof ApiClientError
              ? err.message
              : "You do not have permission to view members for this project."}
          </p>
          <Link
            href="/projects"
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </div>
      );
    }

    if (statusCode === 404 || statusCode === 400) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <RiSearchLine className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
            Project Not Found
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {err instanceof ApiClientError
              ? err.message
              : "The requested project could not be found."}
          </p>
          <Link
            href="/projects"
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 px-6 py-14 text-center"
      >
        <RiAlertLine className="size-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-lg font-semibold text-foreground">
          Unable to load project
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {err instanceof Error ? err.message : "Something went wrong."}
        </p>
        <div className="mt-5 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void projectQuery.refetch()}
            className="gap-1.5"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Link
            href="/projects"
            className={buttonVariants({ variant: "ghost", size: "default" })}
          >
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const project = projectQuery.data;
  const currentUserRole = project.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;
  const hasFilters = searchQuery.trim().length > 0 || roleFilter !== "all";
  const totalMembers = membersQuery.data?.length ?? project.members.length;

  return (
    <div className="space-y-6">
      <ProjectHeader
        project={project}
        currentUserRole={currentUserRole}
        onInviteClick={() => setInviteOpen(true)}
      />

      <ProjectNavigation projectId={project.id} activeTab="members" />

      <ProjectMembersHeader
        projectName={project.title}
        totalMembers={totalMembers}
        currentUserRole={currentUserRole}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        onInviteClick={() => setInviteOpen(true)}
      />

      <AnimatePresence>
        {statusNotice && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground"
          >
            <div className="flex items-center gap-2">
              <RiCheckboxCircleLine
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{statusNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RiCloseLine className="size-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {membersQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {membersQuery.error instanceof ApiClientError
                ? membersQuery.error.message
                : "Unable to load project members."}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void membersQuery.refetch()}
            className="gap-1.5 border-destructive/30 bg-background text-foreground hover:bg-muted"
          >
            <RiRefreshLine className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {membersQuery.isPending ? (
        <MembersTableSkeleton />
      ) : !membersQuery.isError && filteredMembers.length === 0 ? (
        <MembersEmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setSearchQuery("");
            setRoleFilter("all");
          }}
        />
      ) : !membersQuery.isError ? (
        <ProjectMembersTable
          members={filteredMembers}
          currentUserId={currentUser?.id}
          currentUserRole={currentUserRole}
          onChangeRole={(member) => setRoleTarget(member)}
          onRemoveMember={(member) => setRemoveTarget(member)}
        />
      ) : null}

      <ChangeMemberRoleDialog
        key={`role-${roleTarget?.id ?? "closed"}`}
        projectId={project.id}
        member={roleTarget}
        onOpenChange={(open) => {
          if (!open) setRoleTarget(null);
        }}
        onUpdated={(username, newRole) =>
          setStatusNotice(
            `Updated @${username}'s role to ${PROJECT_ROLE_LABELS[newRole]}.`
          )
        }
      />

      <RemoveMemberDialog
        key={`remove-${removeTarget?.id ?? "closed"}`}
        projectId={project.id}
        member={removeTarget}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        onRemoved={(username) =>
          setStatusNotice(`Removed @${username} from the project.`)
        }
      />

      <InviteMemberDialog
        projectId={project.id}
        projectTitle={project.title}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvited={(email, emailSent, message) =>
          setStatusNotice(
            emailSent ? `Invitation sent to ${email}.` : message
          )
        }
      />
    </div>
  );
}
