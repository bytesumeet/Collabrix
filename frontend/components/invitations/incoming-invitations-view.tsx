"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCloseLine,
  RiLoader4Line,
  RiMailLine,
  RiRefreshLine,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { InvitationEmptyState } from "@/components/projects/invitations/invitation-empty-state";
import { InvitationSkeleton } from "@/components/projects/invitations/invitation-skeleton";
import { InvitationStatusBadge } from "@/components/projects/invitations/invitation-status-badge";
import { ProjectRoleBadge } from "@/components/projects/members/project-role-badge";
import { Button } from "@/components/ui/button";
import {
  useAcceptInvitation,
  useMyIncomingInvitations,
  useRejectInvitation,
} from "@/hooks/use-invitations";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { MyPendingInvitationItem } from "@/types/dashboard";

type InvitationTab = "pending" | "accepted" | "rejected";

const TAB_CONFIG: Array<{
  key: InvitationTab;
  label: string;
  emptyTitle: string;
  emptyDescription: string;
}> = [
  {
    key: "pending",
    label: "Pending",
    emptyTitle: "You don't have any pending invitations.",
    emptyDescription:
      "When teammates invite you to collaborate on a project, their invitations will appear here.",
  },
  {
    key: "accepted",
    label: "Accepted",
    emptyTitle: "You haven't accepted any invitations yet.",
    emptyDescription:
      "Projects you join through invitations will be recorded here.",
  },
  {
    key: "rejected",
    label: "Rejected",
    emptyTitle: "You don't have any rejected invitations.",
    emptyDescription:
      "Any project invitations you decline will appear here for reference.",
  },
];

interface StatusNotice {
  tone: "success" | "error";
  text: string;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function IncomingInvitationsView() {
  const invitationsQuery = useMyIncomingInvitations();
  const acceptMutation = useAcceptInvitation();
  const rejectMutation = useRejectInvitation();

  const [activeTab, setActiveTab] = React.useState<InvitationTab>("pending");
  const [activeActionId, setActiveActionId] = React.useState<string | null>(
    null
  );
  const [statusNotice, setStatusNotice] = React.useState<StatusNotice | null>(
    null
  );

  const grouped = React.useMemo<{
    pending: MyPendingInvitationItem[];
    accepted: MyPendingInvitationItem[];
    rejected: MyPendingInvitationItem[];
  }>(() => {
    const all = invitationsQuery.data ?? [];
    return {
      pending: all.filter((inv) => inv.status === "pending"),
      accepted: all.filter((inv) => inv.status === "accepted"),
      rejected: all.filter((inv) => inv.status === "rejected"),
    };
  }, [invitationsQuery.data]);

  const activeConfig =
    TAB_CONFIG.find((tab) => tab.key === activeTab) ?? TAB_CONFIG[0];
  const visibleInvitations = grouped[activeTab];

  const handleAccept = async (invitation: MyPendingInvitationItem) => {
    setActiveActionId(invitation.id);
    setStatusNotice(null);
    try {
      await acceptMutation.mutateAsync(invitation.id);
      setStatusNotice({
        tone: "success",
        text: `Accepted invitation to join ${invitation.project.title}. You can now access it in My Projects.`,
      });
    } catch (error) {
      setStatusNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Unable to accept invitation. Please try again.",
      });
    } finally {
      setActiveActionId(null);
    }
  };

  const handleDecline = async (invitation: MyPendingInvitationItem) => {
    setActiveActionId(invitation.id);
    setStatusNotice(null);
    try {
      await rejectMutation.mutateAsync(invitation.id);
      setStatusNotice({
        tone: "success",
        text: `Declined invitation for ${invitation.project.title}.`,
      });
    } catch (error) {
      setStatusNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Unable to decline invitation. Please try again.",
      });
    } finally {
      setActiveActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="border-b border-border/70 pb-5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Invitations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage project invitations you&apos;ve received.
        </p>
      </div>

      {/* Feedback Banner */}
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
              statusNotice.tone === "success"
                ? "border-primary/30 bg-primary/10 text-foreground"
                : "border-destructive/30 bg-destructive/10 text-destructive"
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
                  className="size-4 shrink-0"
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

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Incoming invitation status tabs"
        className="flex items-center gap-1 overflow-x-auto border-b border-border/70"
      >
        {TAB_CONFIG.map((tab) => {
          const isActive = activeTab === tab.key;
          const count = grouped[tab.key].length;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium",
                  isActive && tab.key === "pending" && count > 0
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {count}
              </span>
              {isActive && (
                <motion.span
                  layoutId="incoming-invitations-active-tab"
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Invitations Content */}
      {invitationsQuery.isPending ? (
        <InvitationSkeleton rows={3} />
      ) : invitationsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 px-6 py-12 text-center"
        >
          <RiAlertLine className="size-7 text-destructive" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-semibold text-foreground">
            Unable to load invitations
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {invitationsQuery.error instanceof ApiClientError
              ? invitationsQuery.error.message
              : "Something went wrong while fetching your invitations."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void invitationsQuery.refetch()}
            className="mt-4 gap-1.5"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : visibleInvitations.length === 0 ? (
        <InvitationEmptyState
          title={activeConfig.emptyTitle}
          description={activeConfig.emptyDescription}
        />
      ) : (
        <div className="space-y-3">
          {visibleInvitations.map((invitation) => {
            const isActioning = activeActionId === invitation.id;
            const isPending = invitation.status === "pending";
            const isAccepted = invitation.status === "accepted";

            return (
              <article
                key={invitation.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <RiMailLine className="size-4" aria-hidden="true" />
                    </span>
                    {isAccepted ? (
                      <Link
                        href={`/projects/${invitation.project.id}`}
                        className="truncate font-heading text-base font-semibold text-card-foreground transition-colors hover:text-primary"
                      >
                        {invitation.project.title}
                      </Link>
                    ) : (
                      <h2 className="truncate font-heading text-base font-semibold text-card-foreground">
                        {invitation.project.title}
                      </h2>
                    )}
                    {invitation.role && (
                      <ProjectRoleBadge role={invitation.role} />
                    )}
                    <InvitationStatusBadge status={invitation.status} />
                  </div>

                  {invitation.project.description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {invitation.project.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <RiUserLine className="size-3.5" aria-hidden="true" />
                      <span>
                        Invited by{" "}
                        <span className="font-mono font-medium text-foreground">
                          @{invitation.invitedBy.username}
                        </span>
                        {invitation.invitedBy.email && (
                          <span className="ml-1 text-muted-foreground">
                            ({invitation.invitedBy.email})
                          </span>
                        )}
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

                {isPending && (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isActioning}
                      onClick={() => void handleDecline(invitation)}
                      className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      {isActioning && rejectMutation.isPending ? (
                        <RiLoader4Line className="size-3.5 animate-spin" />
                      ) : (
                        <RiCloseCircleLine className="size-3.5" />
                      )}
                      <span>Decline</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isActioning}
                      onClick={() => void handleAccept(invitation)}
                      className="gap-1.5 text-xs font-medium"
                    >
                      {isActioning && acceptMutation.isPending ? (
                        <RiLoader4Line className="size-3.5 animate-spin" />
                      ) : (
                        <RiCheckboxCircleLine className="size-3.5" />
                      )}
                      <span>Accept</span>
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
