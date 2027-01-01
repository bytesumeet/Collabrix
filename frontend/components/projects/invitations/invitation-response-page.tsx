"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  RiAlertLine,
  RiArrowRightLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiLoader4Line,
  RiMailOpenLine,
  RiTimeLine,
} from "@remixicon/react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import {
  useAcceptInvitation,
  useMyPendingInvitations,
  useRejectInvitation,
} from "@/hooks/use-invitations";
import { ApiClientError } from "@/lib/api-client";
import { invitationIdSchema } from "@/schemas/invitation.schema";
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

export function InvitationResponsePage() {
  const params = useParams<{ invitationId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawId =
    typeof params?.invitationId === "string" ? params.invitationId : null;
  const rawAction = searchParams.get("action");
  const emailAction =
    rawAction === "accept" || rawAction === "reject" ? rawAction : null;

  const validInvitationId = React.useMemo(() => {
    if (!rawId) return null;
    const parsed = invitationIdSchema.safeParse(rawId);
    return parsed.success ? parsed.data : null;
  }, [rawId]);

  const {
    data: currentUser,
    isPending: authPending,
    isError: authError,
  } = useCurrentUser();
  const pendingInvitationsQuery = useMyPendingInvitations(
    Boolean(currentUser) && Boolean(validInvitationId)
  );

  const acceptMutation = useAcceptInvitation();
  const rejectMutation = useRejectInvitation();

  const [acceptedProjectId, setAcceptedProjectId] = React.useState<
    string | null
  >(null);
  const [rejectedDone, setRejectedDone] = React.useState(false);
  const [responseError, setResponseError] = React.useState<{
    statusCode: number;
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!authPending && (authError || !currentUser) && rawId) {
      const target = emailAction
        ? `/invitations/${rawId}?action=${emailAction}`
        : `/invitations/${rawId}`;
      router.replace(`/sign-in?next=${encodeURIComponent(target)}`);
    }
  }, [authPending, authError, currentUser, rawId, emailAction, router]);

  if (!validInvitationId) {
    return (
      <AuthShell
        title="Invalid invitation"
        description="This project invitation link is malformed or incomplete."
      >
        <div className="space-y-5">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>Invalid invitation ID.</p>
          </div>
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-10 w-full justify-center"
            )}
          >
            Go to Dashboard
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (authPending || authError || !currentUser) {
    return (
      <AuthShell
        title="Project invitation"
        description="Verifying your Collabrix session before loading this invitation."
      >
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <RiLoader4Line
            className="size-7 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="text-xs text-muted-foreground">
            {authPending
              ? "Checking authentication..."
              : "Redirecting to sign in..."}
          </p>
        </div>
      </AuthShell>
    );
  }

  const matchedInvitation = pendingInvitationsQuery.data?.find(
    (inv) => inv.id === validInvitationId
  );

  const handleAccept = async () => {
    setResponseError(null);
    try {
      const res = await acceptMutation.mutateAsync(validInvitationId);
      setAcceptedProjectId(res.data.invitation.projectId);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setResponseError({
          statusCode: error.statusCode,
          message: error.message,
        });
      } else {
        setResponseError({
          statusCode: 500,
          message: "Unable to accept invitation. Please try again.",
        });
      }
    }
  };

  const handleReject = async () => {
    setResponseError(null);
    try {
      await rejectMutation.mutateAsync(validInvitationId);
      setRejectedDone(true);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setResponseError({
          statusCode: error.statusCode,
          message: error.message,
        });
      } else {
        setResponseError({
          statusCode: 500,
          message: "Unable to reject invitation. Please try again.",
        });
      }
    }
  };

  const isBusy = acceptMutation.isPending || rejectMutation.isPending;

  if (acceptedProjectId) {
    return (
      <AuthShell
        title="Invitation accepted"
        description="You have joined the project workspace as a Member."
      >
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/10 p-4"
          >
            <RiCheckboxCircleLine
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-1 text-xs">
              <p className="font-medium text-foreground">
                Welcome to{" "}
                {matchedInvitation?.project.title ?? "the project"}!
              </p>
              <p className="text-muted-foreground">
                You can now view project details, team members, and tasks.
              </p>
            </div>
          </div>

          <Link
            href={`/projects/${acceptedProjectId}`}
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-10 w-full justify-center gap-2"
            )}
          >
            <span>Open Project</span>
            <RiArrowRightLine className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (rejectedDone) {
    return (
      <AuthShell
        title="Invitation declined"
        description="You have declined this project invitation."
      >
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-border bg-muted/60 p-4"
          >
            <RiCloseCircleLine
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              The invitation has been marked as rejected.
            </p>
          </div>

          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-10 w-full justify-center"
            )}
          >
            Go to Dashboard
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Project invitation"
      description={`Signed in as @${currentUser.username}. Respond to this project invitation below.`}
    >
      <div className="space-y-5">
        {responseError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{responseError.message}</p>
              {responseError.statusCode === 400 && (
                <p className="text-[11px] opacity-90">
                  This invitation may have expired or already been responded to.
                </p>
              )}
            </div>
          </div>
        )}

        {pendingInvitationsQuery.isPending ? (
          <div className="h-24 animate-pulse rounded-xl bg-muted/70" />
        ) : matchedInvitation ? (
          <div className="space-y-2 rounded-xl border border-border bg-background/60 p-4">
            <div className="flex items-center gap-2">
              <RiMailOpenLine
                className="size-4 text-primary"
                aria-hidden="true"
              />
              <p className="font-heading text-sm font-semibold text-foreground">
                {matchedInvitation.project.title}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Invited by{" "}
              <span className="font-mono font-medium text-foreground">
                @{matchedInvitation.invitedBy.username}
              </span>{" "}
              as <span className="font-mono">Member</span>.
            </p>
            <p className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <RiTimeLine className="size-3.5" aria-hidden="true" />
              <span>Expires {formatDate(matchedInvitation.expiresAt)}</span>
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-background/60 p-4 text-xs leading-relaxed text-muted-foreground">
            Invitation ID:{" "}
            <span className="font-mono text-foreground">
              {validInvitationId}
            </span>
            . If this invitation is still valid and addressed to your account,
            you can accept or decline it below.
          </div>
        )}

        {emailAction && !responseError && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/10 p-3.5 text-xs text-foreground"
          >
            <RiMailOpenLine
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              {emailAction === "accept"
                ? "Confirm below to accept this project invitation and join the team."
                : "Confirm below to decline this project invitation."}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            type="button"
            variant={emailAction === "reject" ? "destructive" : "outline"}
            size="lg"
            disabled={isBusy}
            onClick={handleReject}
            className="h-10 flex-1 gap-2"
          >
            {rejectMutation.isPending && (
              <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>{rejectMutation.isPending ? "Declining..." : "Decline"}</span>
          </Button>
          <Button
            type="button"
            variant={emailAction === "reject" ? "outline" : "default"}
            size="lg"
            disabled={isBusy}
            onClick={handleAccept}
            className="h-10 flex-1 gap-2 font-medium"
          >
            {acceptMutation.isPending && (
              <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {acceptMutation.isPending ? "Accepting..." : "Accept Invitation"}
            </span>
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
