"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiFileTextLine,
  RiLoader4Line,
  RiRefreshLine,
  RiSendPlane2Line,
  RiTimeLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { PROJECT_ROLE_LABELS } from "@/components/projects/project-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useApproveTaskSubmission,
  useCreateTaskSubmission,
  useRequestChangesTaskSubmission,
  useResubmitTaskSubmission,
  useTaskSubmissions,
} from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import {
  approveSubmissionFormSchema,
  requestChangesSubmissionFormSchema,
  taskSubmissionFormSchema,
  type ApproveSubmissionFormInput,
  type RequestChangesSubmissionFormInput,
  type TaskSubmissionFormInput,
} from "@/schemas/task.schema";
import type {
  ProjectRole,
  TaskSubmissionItem,
  TaskSubmissionStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

const SUBMISSION_STATUS_META: Record<
  TaskSubmissionStatus,
  {
    label: string;
    className: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pending_review: {
    label: "Pending Review",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    Icon: RiTimeLine,
  },
  approved: {
    label: "Approved",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    Icon: RiCheckDoubleLine,
  },
  changes_requested: {
    label: "Changes Requested",
    className:
      "border-destructive/30 bg-destructive/10 text-destructive",
    Icon: RiErrorWarningLine,
  },
};

function SubmissionStatusBadge({ status }: { status: TaskSubmissionStatus }) {
  const meta = SUBMISSION_STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
        meta.className
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

interface ResubmitFormProps {
  projectId: string;
  taskId: string;
  submission: TaskSubmissionItem;
  onCancel: () => void;
  onSuccess: () => void;
  onError: (message: string) => void;
}

function InlineResubmitForm({
  projectId,
  taskId,
  submission,
  onCancel,
  onSuccess,
  onError,
}: ResubmitFormProps) {
  const resubmitMutation = useResubmitTaskSubmission(projectId, taskId);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskSubmissionFormInput>({
    resolver: zodResolver(taskSubmissionFormSchema),
    defaultValues: { description: submission.description },
  });

  const busy = isSubmitting || resubmitMutation.isPending;

  const onSubmit = async (values: TaskSubmissionFormInput) => {
    if (busy) return;
    try {
      await resubmitMutation.mutateAsync({
        submissionId: submission.id,
        payload: values,
      });
      onSuccess();
    } catch (error) {
      onError(
        error instanceof ApiClientError
          ? error.message
          : "Failed to resubmit work."
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mt-3 space-y-2.5 border-t border-border/70 pt-3"
      noValidate
    >
      <label
        htmlFor={`resubmit-${submission.id}`}
        className="block text-xs font-medium text-muted-foreground"
      >
        Update your work description and resubmit for review
      </label>
      <textarea
        id={`resubmit-${submission.id}`}
        rows={4}
        disabled={busy}
        aria-invalid={Boolean(errors.description)}
        className={cn(
          "flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
          errors.description &&
            "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
        )}
        {...register("description")}
      />
      {errors.description && (
        <p className="text-xs text-destructive">{errors.description.message}</p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={busy} className="gap-1.5">
          {busy ? (
            <RiLoader4Line className="size-3.5 animate-spin" />
          ) : (
            <RiSendPlane2Line className="size-3.5" aria-hidden="true" />
          )}
          <span>{busy ? "Resubmitting..." : "Resubmit Work"}</span>
        </Button>
      </div>
    </form>
  );
}

interface TaskSubmissionsSectionProps {
  projectId: string;
  taskId: string;
  assignedTo: string | null;
  assigneeRole?: ProjectRole;
  currentUserId?: string;
  currentUserRole?: ProjectRole;
  onNotify?: (tone: "success" | "error", text: string) => void;
}

export function TaskSubmissionsSection({
  projectId,
  taskId,
  assignedTo,
  assigneeRole,
  currentUserId,
  currentUserRole,
  onNotify,
}: TaskSubmissionsSectionProps) {
  const submissionsQuery = useTaskSubmissions(projectId, taskId);
  const createMutation = useCreateTaskSubmission(projectId, taskId);
  const approveMutation = useApproveTaskSubmission(projectId, taskId);
  const requestChangesMutation = useRequestChangesTaskSubmission(
    projectId,
    taskId
  );

  const [resubmittingId, setResubmittingId] = React.useState<string | null>(
    null
  );
  const [approveTarget, setApproveTarget] =
    React.useState<TaskSubmissionItem | null>(null);
  const [changesTarget, setChangesTarget] =
    React.useState<TaskSubmissionItem | null>(null);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [reviewError, setReviewError] = React.useState<string | null>(null);

  const createForm = useForm<TaskSubmissionFormInput>({
    resolver: zodResolver(taskSubmissionFormSchema),
    defaultValues: { description: "" },
  });

  const approveForm = useForm<ApproveSubmissionFormInput>({
    resolver: zodResolver(approveSubmissionFormSchema),
    defaultValues: { feedback: "" },
  });

  const changesForm = useForm<RequestChangesSubmissionFormInput>({
    resolver: zodResolver(requestChangesSubmissionFormSchema),
    defaultValues: { feedback: "" },
  });

  const submissions = submissionsQuery.data ?? [];
  const latestSubmission = submissions[0] ?? null;

  const isSubmittedByCurrentAdmin =
    currentUserRole === "project_admin" &&
    latestSubmission?.submitter.id === currentUserId;

  const canReview =
    assigneeRole === "project_admin" || isSubmittedByCurrentAdmin
      ? currentUserRole === "project_owner"
      : currentUserRole === "project_owner" ||
        currentUserRole === "project_admin";

  const isEligibleSubmitter = Boolean(
    currentUserId &&
      (assignedTo !== null
        ? assignedTo === currentUserId
        : currentUserRole === "project_owner" ||
          currentUserRole === "project_admin")
  );

  const hasPendingOrApproved = submissions.some(
    (s) => s.reviewStatus === "pending_review" || s.reviewStatus === "approved"
  );
  const hasChangesRequestedByCurrentUser = submissions.some(
    (s) =>
      s.reviewStatus === "changes_requested" &&
      s.submitter.id === currentUserId
  );

  const showNewSubmissionForm =
    isEligibleSubmitter &&
    !hasPendingOrApproved &&
    !hasChangesRequestedByCurrentUser;

  const onCreateSubmit = async (values: TaskSubmissionFormInput) => {
    if (createMutation.isPending) return;
    setCreateError(null);
    try {
      await createMutation.mutateAsync(values);
      createForm.reset();
      onNotify?.("success", "Work submitted for review.");
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to submit work.";
      setCreateError(msg);
      onNotify?.("error", msg);
    }
  };

  const onApproveSubmit = async (values: ApproveSubmissionFormInput) => {
    if (!approveTarget || approveMutation.isPending) return;
    setReviewError(null);
    try {
      await approveMutation.mutateAsync({
        submissionId: approveTarget.id,
        payload: values,
      });
      setApproveTarget(null);
      approveForm.reset();
      onNotify?.("success", "Submission approved.");
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to approve submission.";
      setReviewError(msg);
      onNotify?.("error", msg);
    }
  };

  const onRequestChangesSubmit = async (
    values: RequestChangesSubmissionFormInput
  ) => {
    if (!changesTarget || requestChangesMutation.isPending) return;
    setReviewError(null);
    try {
      await requestChangesMutation.mutateAsync({
        submissionId: changesTarget.id,
        payload: values,
      });
      setChangesTarget(null);
      changesForm.reset();
      onNotify?.("success", "Changes requested with feedback.");
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to request changes.";
      setReviewError(msg);
      onNotify?.("error", msg);
    }
  };

  const createBusy =
    createForm.formState.isSubmitting || createMutation.isPending;

  return (
    <motion.section
      id="work-submissions"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.04, ease: EASE_OUT_EXPO }}
      aria-label="Work submissions"
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiFileTextLine className="size-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-base font-semibold text-card-foreground">
              Work Submissions
            </h3>
            <p className="text-xs text-muted-foreground">
              Submit written work updates and track review decisions.
            </p>
          </div>
        </div>

        {!submissionsQuery.isPending && !submissionsQuery.isError && (
          <div className="flex items-center gap-2">
            {latestSubmission && (
              <SubmissionStatusBadge status={latestSubmission.reviewStatus} />
            )}
            <span className="font-mono text-xs text-muted-foreground">
              {submissions.length}{" "}
              {submissions.length === 1 ? "submission" : "submissions"}
            </span>
          </div>
        )}
      </div>

      {/* New Submission Form */}
      {showNewSubmissionForm && (
        <form
          onSubmit={createForm.handleSubmit(onCreateSubmit)}
          className="mt-4 rounded-xl border border-border/80 bg-background/60 p-4"
          noValidate
        >
          {createError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <RiAlertLine
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{createError}</p>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="new-task-submission"
              className="text-xs font-medium text-foreground"
            >
              Submit Work Summary
            </label>
            <textarea
              id="new-task-submission"
              rows={4}
              disabled={createBusy}
              placeholder="Describe the work completed, implementation notes, or verification details..."
              aria-invalid={Boolean(createForm.formState.errors.description)}
              className={cn(
                "flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                createForm.formState.errors.description &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...createForm.register("description")}
            />
            {createForm.formState.errors.description && (
              <p className="text-xs text-destructive">
                {createForm.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="mt-3 flex justify-end">
            <Button
              type="submit"
              size="default"
              disabled={createBusy}
              className="gap-2 text-xs font-medium"
            >
              {createBusy ? (
                <RiLoader4Line className="size-3.5 animate-spin" />
              ) : (
                <RiSendPlane2Line className="size-3.5" aria-hidden="true" />
              )}
              <span>{createBusy ? "Submitting..." : "Submit Work"}</span>
            </Button>
          </div>
        </form>
      )}

      {/* Submission History */}
      <div className="mt-4 space-y-3">
        {submissionsQuery.isPending ? (
          <div className="space-y-3" aria-label="Loading submissions">
            <div className="h-24 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : submissionsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
          >
            <div className="flex items-center gap-2">
              <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {submissionsQuery.error instanceof ApiClientError
                  ? submissionsQuery.error.message
                  : "Unable to load task submissions."}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void submissionsQuery.refetch()}
              className="gap-1.5 border-destructive/30 bg-background text-foreground"
            >
              <RiRefreshLine className="size-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : submissions.length === 0 ? (
          !showNewSubmissionForm && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <RiFileTextLine className="size-5" aria-hidden="true" />
              </div>
              <h4 className="mt-3 font-heading text-sm font-semibold text-foreground">
                No work submitted yet
              </h4>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {assignedTo
                  ? "The assigned team member has not submitted work for review yet."
                  : "Assign this task or submit work as a project owner/admin."}
              </p>
            </div>
          )
        ) : (
          <AnimatePresence initial={false}>
            {submissions.map((submission) => {
              const canResubmit =
                submission.reviewStatus === "changes_requested" &&
                submission.submitter.id === currentUserId &&
                (assignedTo === null || assignedTo === currentUserId);
              const canShowReviewActions =
                canReview && submission.reviewStatus === "pending_review";
              const isResubmitting = resubmittingId === submission.id;

              return (
                <motion.div
                  key={submission.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="rounded-xl border border-border/80 bg-background/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-foreground">
                        @{submission.submitter.username}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        · Submitted {formatDateTime(submission.submittedAt)}
                      </span>
                    </div>
                    <SubmissionStatusBadge status={submission.reviewStatus} />
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {submission.description}
                  </p>

                  {submission.reviewStatus !== "pending_review" && (
                    <div
                      aria-label="Review details"
                      className="mt-3 rounded-xl border border-border/80 bg-muted/40 p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                        <span className="font-heading text-xs font-semibold text-foreground">
                          Review Details
                        </span>
                        <SubmissionStatusBadge status={submission.reviewStatus} />
                      </div>

                      <dl className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        <div>
                          <dt className="text-[11px] text-muted-foreground">
                            Reviewed by
                          </dt>
                          <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-xs font-medium text-foreground">
                            <span>
                              {submission.reviewer
                                ? `@${submission.reviewer.username}`
                                : "Former member"}
                            </span>
                            {submission.reviewer?.role && (
                              <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                                {PROJECT_ROLE_LABELS[submission.reviewer.role]}
                              </span>
                            )}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-[11px] text-muted-foreground">
                            Reviewed on
                          </dt>
                          <dd className="mt-0.5 font-mono text-xs font-medium text-foreground">
                            {submission.reviewedAt
                              ? formatDateTime(submission.reviewedAt)
                              : "—"}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-2.5 border-t border-border/60 pt-2">
                        <p className="text-[11px] text-muted-foreground">
                          Feedback
                        </p>
                        {submission.reviewFeedback?.trim() ? (
                          <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                            {submission.reviewFeedback}
                          </p>
                        ) : (
                          <p className="mt-1 italic text-muted-foreground">
                            No additional feedback provided.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {isResubmitting ? (
                    <InlineResubmitForm
                      projectId={projectId}
                      taskId={taskId}
                      submission={submission}
                      onCancel={() => setResubmittingId(null)}
                      onSuccess={() => {
                        setResubmittingId(null);
                        onNotify?.("success", "Work resubmitted for review.");
                      }}
                      onError={(msg) => onNotify?.("error", msg)}
                    />
                  ) : (
                    (canShowReviewActions || canResubmit) && (
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
                        {canResubmit && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setResubmittingId(submission.id)}
                            className="gap-1.5 text-xs"
                          >
                            <RiRefreshLine
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <span>Resubmit Work</span>
                          </Button>
                        )}
                        {canShowReviewActions && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setReviewError(null);
                                changesForm.reset({ feedback: "" });
                                setChangesTarget(submission);
                              }}
                              className="gap-1.5 text-xs"
                            >
                              <RiErrorWarningLine
                                className="size-3.5 text-destructive"
                                aria-hidden="true"
                              />
                              <span>Request Changes</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setReviewError(null);
                                approveForm.reset({ feedback: "" });
                                setApproveTarget(submission);
                              }}
                              className="gap-1.5 text-xs"
                            >
                              <RiCheckDoubleLine
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>Approve</span>
                            </Button>
                          </>
                        )}
                      </div>
                    )
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Approve Submission Dialog */}
      <Dialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setApproveTarget(null);
            setReviewError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Submission</DialogTitle>
            <DialogDescription>
              Approve work submitted by{" "}
              <span className="font-mono font-medium text-foreground">
                @{approveTarget?.submitter.username}
              </span>
              . You can optionally include review notes.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={approveForm.handleSubmit(onApproveSubmit)}
            className="mt-4 space-y-4"
            noValidate
          >
            {reviewError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <RiAlertLine
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{reviewError}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="approve-feedback"
                className="text-xs font-medium text-foreground"
              >
                Feedback (optional)
              </label>
              <textarea
                id="approve-feedback"
                rows={3}
                disabled={approveMutation.isPending}
                placeholder="Optional approval note..."
                className="flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50"
                {...approveForm.register("feedback")}
              />
              {approveForm.formState.errors.feedback && (
                <p className="text-xs text-destructive">
                  {approveForm.formState.errors.feedback.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={approveMutation.isPending}
                onClick={() => setApproveTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={approveMutation.isPending}
                className="gap-2 font-medium"
              >
                {approveMutation.isPending && (
                  <RiLoader4Line className="size-4 animate-spin" />
                )}
                <span>
                  {approveMutation.isPending
                    ? "Approving..."
                    : "Confirm Approval"}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request Changes Dialog */}
      <Dialog
        open={Boolean(changesTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setChangesTarget(null);
            setReviewError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Changes</DialogTitle>
            <DialogDescription>
              Provide written feedback explaining what{" "}
              <span className="font-mono font-medium text-foreground">
                @{changesTarget?.submitter.username}
              </span>{" "}
              needs to update before resubmitting.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={changesForm.handleSubmit(onRequestChangesSubmit)}
            className="mt-4 space-y-4"
            noValidate
          >
            {reviewError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <RiAlertLine
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{reviewError}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="request-changes-feedback"
                className="text-xs font-medium text-foreground"
              >
                Feedback <span className="text-destructive">*</span>
              </label>
              <textarea
                id="request-changes-feedback"
                rows={4}
                disabled={requestChangesMutation.isPending}
                placeholder="Describe the requested changes..."
                aria-invalid={Boolean(changesForm.formState.errors.feedback)}
                className={cn(
                  "flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  changesForm.formState.errors.feedback &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...changesForm.register("feedback")}
              />
              {changesForm.formState.errors.feedback && (
                <p className="text-xs text-destructive">
                  {changesForm.formState.errors.feedback.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={requestChangesMutation.isPending}
                onClick={() => setChangesTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="lg"
                disabled={requestChangesMutation.isPending}
                className="gap-2 font-medium"
              >
                {requestChangesMutation.isPending && (
                  <RiLoader4Line className="size-4 animate-spin" />
                )}
                <span>
                  {requestChangesMutation.isPending
                    ? "Sending..."
                    : "Request Changes"}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </motion.section>
  );
}
