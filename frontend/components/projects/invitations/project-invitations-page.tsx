"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCloseLine,
  RiLoader4Line,
  RiLockLine,
  RiMailSendLine,
  RiRefreshLine,
  RiSearchLine,
  RiTimeLine,
  RiUserAddLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { ProjectRoleBadge } from "@/components/projects/members/project-role-badge";
import { InvitationEmptyState } from "@/components/projects/invitations/invitation-empty-state";
import { InvitationSkeleton } from "@/components/projects/invitations/invitation-skeleton";
import { InvitationStatusBadge } from "@/components/projects/invitations/invitation-status-badge";
import { InviteMemberDialog } from "@/components/projects/invitations/invite-member-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import {
  useProjectInvitations,
  useResendProjectInvitation,
  useRevokeProjectInvitation,
} from "@/hooks/use-invitations";
import { useProjectDetails } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const REINVITE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function getReinviteCooldownLabel(
  updatedAt: string,
  createdAt: string,
  nowMs: number
): string | null {
  const lastSent = new Date(updatedAt || createdAt).getTime();
  if (Number.isNaN(lastSent)) return null;
  const remainingMs = REINVITE_COOLDOWN_MS - (nowMs - lastSent);
  if (remainingMs <= 0) return null;

  const remainingHours = Math.floor(remainingMs / (60 * 60 * 1000));
  if (remainingHours >= 1) {
    return `${remainingHours}h left`;
  }
  const remainingMinutes = Math.max(1, Math.ceil(remainingMs / (60 * 1000)));
  return `${remainingMinutes}m left`;
}

interface StatusNotice {
  tone: "success" | "warning" | "error";
  text: string;
}

export function ProjectInvitationsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);

  const project = projectQuery.data;
  const currentUserRole = project?.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;
  const canInvite =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";

  const projectInvitationsQuery = useProjectInvitations(
    projectId,
    projectQuery.isSuccess && canInvite
  );
  const resendMutation = useResendProjectInvitation(projectId ?? "");
  const revokeMutation = useRevokeProjectInvitation(projectId ?? "");

  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [statusNotice, setStatusNotice] = React.useState<StatusNotice | null>(
    null
  );
  const [activeActionId, setActiveActionId] = React.useState<string | null>(
    null
  );
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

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

  if (projectQuery.isError || !project) {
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

  const handleResend = async (invitationId: string, email: string) => {
    setActiveActionId(invitationId);
    try {
      const response = await resendMutation.mutateAsync(invitationId);
      if (response.data.emailSent) {
        setStatusNotice({
          tone: "success",
          text: `Invitation email resent to ${email}.`,
        });
      } else {
        setStatusNotice({
          tone: "warning",
          text: response.message,
        });
      }
    } catch (error) {
      setStatusNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to resend invitation.",
      });
    } finally {
      setActiveActionId(null);
    }
  };

  const handleRevoke = async (invitationId: string, email: string) => {
    setActiveActionId(invitationId);
    try {
      await revokeMutation.mutateAsync(invitationId);
      setStatusNotice({
        tone: "success",
        text: `Revoked pending invitation for ${email}.`,
      });
    } catch (error) {
      setStatusNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to revoke invitation.",
      });
    } finally {
      setActiveActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <ProjectHeader
        project={project}
        currentUserRole={currentUserRole}
        onInviteClick={() => setInviteOpen(true)}
      />

      <ProjectNavigation projectId={project.id} activeTab="invitations" />

      <div className="border-b border-border/70 pb-5">
        <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Project Invitations
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Invite registered Collabrix users to{" "}
          <span className="font-medium text-foreground">{project.title}</span>.
        </p>
      </div>

      <AnimatePresence>
        {statusNotice && (
          <motion.div
            role={statusNotice.tone === "error" ? "alert" : "status"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs",
              statusNotice.tone === "success" &&
                "border-primary/30 bg-primary/10 text-foreground",
              statusNotice.tone === "warning" &&
                "border-amber-500/40 bg-amber-500/10 text-foreground",
              statusNotice.tone === "error" &&
                "border-destructive/30 bg-destructive/10 text-destructive"
            )}
          >
            <div className="flex items-center gap-2">
              {statusNotice.tone === "success" ? (
                <RiCheckboxCircleLine
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <RiAlertLine
                  className={cn(
                    "size-4 shrink-0",
                    statusNotice.tone === "warning" && "text-amber-500"
                  )}
                  aria-hidden="true"
                />
              )}
              <span>{statusNotice.text}</span>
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

      {/* Pending & Sent Project Invitations (Owner/Admin) */}
      {canInvite ? (
        <>
          {/* Pending Project Invitations */}
          <section className="space-y-4">
            {(() => {
              const pendingInvitations = (
                projectInvitationsQuery.data ?? []
              ).filter((inv) => inv.status === "pending");

              return (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      Pending Project Invitations
                    </h3>
                    {projectInvitationsQuery.data && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {pendingInvitations.length} pending
                      </span>
                    )}
                  </div>

                  {projectInvitationsQuery.isPending ? (
                    <InvitationSkeleton rows={2} />
                  ) : projectInvitationsQuery.isError ? (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
                    >
                      <div className="flex items-center gap-2">
                        <RiAlertLine
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Unable to load pending project invitations.</span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void projectInvitationsQuery.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : pendingInvitations.length === 0 ? (
                    <InvitationEmptyState
                      title="No pending project invitations"
                      description="Pending invitations awaiting a response for this project will appear here."
                      action={
                        <Button
                          type="button"
                          size="default"
                          onClick={() => setInviteOpen(true)}
                          className="gap-2"
                        >
                          <RiUserAddLine
                            className="size-4"
                            aria-hidden="true"
                          />
                          <span>Invite Members</span>
                        </Button>
                      }
                    />
                  ) : (
                    <div className="space-y-3">
                      {pendingInvitations.map((inv) => {
                        const isActioning = activeActionId === inv.id;
                        const cooldownLabel = getReinviteCooldownLabel(
                          inv.updatedAt,
                          inv.createdAt,
                          nowMs
                        );
                        const isReinviteDisabled =
                          isActioning || Boolean(cooldownLabel);

                        return (
                          <div
                            key={inv.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-medium text-foreground">
                                  {inv.invitedUser.email}
                                </span>
                                <span className="font-mono text-xs text-muted-foreground">
                                  (@{inv.invitedUser.username})
                                </span>
                                <ProjectRoleBadge role={inv.role} />
                                <InvitationStatusBadge status={inv.status} />
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  <RiCalendarLine
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Sent {formatDate(inv.createdAt)}</span>
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <RiTimeLine
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Expires {formatDate(inv.expiresAt)}
                                  </span>
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isReinviteDisabled}
                                title={
                                  cooldownLabel
                                    ? `You can send 1 reinvite email every 24 hours (${cooldownLabel}).`
                                    : "Send another invitation email"
                                }
                                onClick={() =>
                                  void handleResend(
                                    inv.id,
                                    inv.invitedUser.email
                                  )
                                }
                                className="gap-1.5 text-xs"
                              >
                                {isActioning && resendMutation.isPending ? (
                                  <RiLoader4Line className="size-3.5 animate-spin" />
                                ) : (
                                  <RiMailSendLine className="size-3.5" />
                                )}
                                <span>
                                  {cooldownLabel
                                    ? `Reinvite (${cooldownLabel})`
                                    : "Reinvite"}
                                </span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isActioning}
                                onClick={() =>
                                  void handleRevoke(
                                    inv.id,
                                    inv.invitedUser.email
                                  )
                                }
                                className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                {isActioning && revokeMutation.isPending ? (
                                  <RiLoader4Line className="size-3.5 animate-spin" />
                                ) : (
                                  <RiCloseCircleLine className="size-3.5" />
                                )}
                                <span>Revoke</span>
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </section>

          {/* Sent Project Invitations (Accepted & Rejected only) */}
          <section className="space-y-4">
            {(() => {
              const respondedInvitations = (
                projectInvitationsQuery.data ?? []
              ).filter(
                (inv) => inv.status === "accepted" || inv.status === "rejected"
              );

              return (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      Sent Project Invitations
                    </h3>
                    {projectInvitationsQuery.data && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {respondedInvitations.length} total
                      </span>
                    )}
                  </div>

                  {projectInvitationsQuery.isPending ? (
                    <InvitationSkeleton rows={2} />
                  ) : projectInvitationsQuery.isError ? (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
                    >
                      <div className="flex items-center gap-2">
                        <RiAlertLine
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Unable to load project invitations.</span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void projectInvitationsQuery.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : respondedInvitations.length === 0 ? (
                    <InvitationEmptyState
                      title="No accepted or rejected invitations yet"
                      description="Once invited teammates accept or decline their invitations, they will appear here."
                    />
                  ) : (
                    <div className="space-y-3">
                      {respondedInvitations.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-medium text-foreground">
                                {inv.invitedUser.email}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">
                                (@{inv.invitedUser.username})
                              </span>
                              <ProjectRoleBadge role={inv.role} />
                              <InvitationStatusBadge status={inv.status} />
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <RiCalendarLine
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>Sent {formatDate(inv.createdAt)}</span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <RiTimeLine
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>Expires {formatDate(inv.expiresAt)}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </section>
        </>
      ) : (
        <InvitationEmptyState
          title="Restricted access"
          description="Only Project Owners and Admins can view and manage invitations for this project."
        />
      )}

      <InviteMemberDialog
        projectId={project.id}
        projectTitle={project.title}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvited={(email, emailSent, message) => {
          if (emailSent) {
            setStatusNotice({
              tone: "success",
              text: `Invitation sent to ${email}.`,
            });
          } else {
            setStatusNotice({
              tone: "warning",
              text: message,
            });
          }
        }}
      />
    </div>
  );
}
