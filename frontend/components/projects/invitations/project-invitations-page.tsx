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
  RiMailSendLine,
  RiRefreshLine,
  RiSearchLine,
  RiUserAddLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { InvitationEmptyState } from "@/components/projects/invitations/invitation-empty-state";
import { InvitationList } from "@/components/projects/invitations/invitation-list";
import { InvitationSkeleton } from "@/components/projects/invitations/invitation-skeleton";
import { InviteMemberDialog } from "@/components/projects/invitations/invite-member-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useMyPendingInvitations } from "@/hooks/use-invitations";
import { useProjectDetails } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function ProjectInvitationsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const myInvitationsQuery = useMyPendingInvitations(projectQuery.isSuccess);

  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [statusNotice, setStatusNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (
      projectQuery.error instanceof ApiClientError &&
      projectQuery.error.statusCode === 401
    ) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, router]);

  if (projectQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading project invitations">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <InvitationSkeleton />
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
              : "You do not have permission to view invitations for this project."}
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
        <Button
          type="button"
          variant="outline"
          onClick={() => void projectQuery.refetch()}
          className="mt-5 gap-1.5"
        >
          <RiRefreshLine className="size-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  const project = projectQuery.data;
  const currentUserRole = project.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;
  const canInvite =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";

  return (
    <div className="space-y-6">
      <ProjectHeader
        project={project}
        currentUserRole={currentUserRole}
        onInviteClick={() => setInviteOpen(true)}
      />

      <ProjectNavigation projectId={project.id} activeTab="invitations" />

      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Project Invitations
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Invite registered Collabrix users to{" "}
            <span className="font-medium text-foreground">{project.title}</span>
            .
          </p>
        </div>

        {canInvite && (
          <Button
            type="button"
            size="default"
            onClick={() => setInviteOpen(true)}
            className="h-9 gap-2 self-start px-3.5 text-xs font-medium shadow-xs sm:self-auto"
          >
            <RiUserAddLine className="size-4" aria-hidden="true" />
            <span>Invite Members</span>
          </Button>
        )}
      </div>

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

      {/* Project-level Sent Invitations List (backend endpoint not yet implemented) */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RiMailSendLine className="size-4" aria-hidden="true" />
            </div>
            <h3 className="font-heading text-base font-semibold text-card-foreground">
              Sent Project Invitations
            </h3>
          </div>
          <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            Unavailable
          </span>
        </div>

        <div className="mt-4">
          <InvitationEmptyState
            title="Project invitation list not available"
            description="The backend supports sending invitations (POST /api/v1/projects/:projectId/invitations), but does not yet expose an endpoint to list, resend, or revoke invitations for a specific project."
            action={
              canInvite ? (
                <Button
                  type="button"
                  size="default"
                  onClick={() => setInviteOpen(true)}
                  className="gap-2"
                >
                  <RiUserAddLine className="size-4" aria-hidden="true" />
                  <span>Send an Invitation</span>
                </Button>
              ) : undefined
            }
          />
        </div>
      </section>

      {/* Current User's Pending Invitations (GET /api/v1/project-invitations/me) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-semibold text-foreground">
            Your Pending Invitations
          </h3>
          {myInvitationsQuery.data && (
            <span className="font-mono text-xs text-muted-foreground">
              {myInvitationsQuery.data.length} pending
            </span>
          )}
        </div>

        {myInvitationsQuery.isPending ? (
          <InvitationSkeleton rows={2} />
        ) : myInvitationsQuery.isError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
          >
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>Unable to load your pending invitations.</span>
          </div>
        ) : myInvitationsQuery.data.length === 0 ? (
          <InvitationEmptyState
            title="No pending invitations for you"
            description="When teammates invite you to other Collabrix projects, they will appear here."
          />
        ) : (
          <InvitationList invitations={myInvitationsQuery.data} />
        )}
      </section>

      <InviteMemberDialog
        projectId={project.id}
        projectTitle={project.title}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvited={(email) =>
          setStatusNotice(`Invitation sent to ${email}.`)
        }
      />
    </div>
  );
}
