"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiChat3Line,
  RiDeleteBinLine,
  RiEditLine,
  RiLoader4Line,
  RiRefreshLine,
  RiSendPlane2Line,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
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
  useCreateTaskComment,
  useDeleteTaskComment,
  useTaskComments,
  useUpdateTaskComment,
} from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import {
  taskCommentFormSchema,
  type TaskCommentFormInput,
} from "@/schemas/task.schema";
import type { ProjectRole, TaskCommentItem } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function getInitials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "CL").toUpperCase();
}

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

interface InlineEditCommentFormProps {
  projectId: string;
  taskId: string;
  comment: TaskCommentItem;
  onCancel: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}

function InlineEditCommentForm({
  projectId,
  taskId,
  comment,
  onCancel,
  onSaved,
  onError,
}: InlineEditCommentFormProps) {
  const updateMutation = useUpdateTaskComment(projectId, taskId);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskCommentFormInput>({
    resolver: zodResolver(taskCommentFormSchema),
    defaultValues: { content: comment.content },
  });

  const busy = isSubmitting || updateMutation.isPending;

  const onSubmit = async (values: TaskCommentFormInput) => {
    if (busy) return;
    try {
      await updateMutation.mutateAsync({
        commentId: comment.id,
        payload: values,
      });
      onSaved();
    } catch (error) {
      onError(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update comment."
      );
    }
  };

  const handleEditKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!busy) {
        void handleSubmit(onSubmit)();
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-2 space-y-2" noValidate>
      <textarea
        rows={3}
        disabled={busy}
        aria-label="Edit comment"
        aria-invalid={Boolean(errors.content)}
        onKeyDown={handleEditKeyDown}
        className={cn(
          "flex w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
          errors.content &&
            "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
        )}
        {...register("content")}
      />
      {errors.content && (
        <p className="text-xs text-destructive">{errors.content.message}</p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" size="xs" disabled={busy} className="gap-1.5">
          {busy && <RiLoader4Line className="size-3 animate-spin" />}
          <span>{busy ? "Saving..." : "Save"}</span>
        </Button>
      </div>
    </form>
  );
}

interface TaskCommentsSectionProps {
  projectId: string;
  taskId: string;
  currentUserId?: string;
  currentUserRole?: ProjectRole;
  onNotify?: (tone: "success" | "error", text: string) => void;
}

export function TaskCommentsSection({
  projectId,
  taskId,
  currentUserId,
  currentUserRole,
  onNotify,
}: TaskCommentsSectionProps) {
  const commentsQuery = useTaskComments(projectId, taskId);
  const createMutation = useCreateTaskComment(projectId, taskId);
  const deleteMutation = useDeleteTaskComment(projectId, taskId);

  const [editingCommentId, setEditingCommentId] = React.useState<string | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] =
    React.useState<TaskCommentItem | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskCommentFormInput>({
    resolver: zodResolver(taskCommentFormSchema),
    defaultValues: { content: "" },
  });

  const canAdminDelete =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";

  const onCreateSubmit = async (values: TaskCommentFormInput) => {
    if (createMutation.isPending) return;
    setFormError(null);
    try {
      await createMutation.mutateAsync(values);
      reset();
      onNotify?.("success", "Comment posted.");
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to post comment. Please try again.";
      setFormError(msg);
      onNotify?.("error", msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteMutation.isPending) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      onNotify?.("success", "Comment deleted.");
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : "Failed to delete comment.";
      setDeleteError(msg);
      onNotify?.("error", msg);
    }
  };

  const comments = commentsQuery.data ?? [];
  const createBusy = isSubmitting || createMutation.isPending;

  const handleCreateKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!createBusy) {
        void handleSubmit(onCreateSubmit)();
      }
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.05, ease: EASE_OUT_EXPO }}
      aria-label="Task discussion"
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiChat3Line className="size-4" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-base font-semibold text-card-foreground">
            Comments
          </h3>
        </div>
        {!commentsQuery.isPending && !commentsQuery.isError && (
          <span className="font-mono text-xs text-muted-foreground">
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </span>
        )}
      </div>

      {/* Comments List */}
      <div className="mt-4 space-y-3">
        {commentsQuery.isPending ? (
          <div className="space-y-3" aria-label="Loading comments">
            <div className="h-20 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-20 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : commentsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
          >
            <div className="flex items-center gap-2">
              <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {commentsQuery.error instanceof ApiClientError
                  ? commentsQuery.error.message
                  : "Unable to load comments."}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void commentsQuery.refetch()}
              className="gap-1.5 border-destructive/30 bg-background text-foreground"
            >
              <RiRefreshLine className="size-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <RiChat3Line className="size-5" aria-hidden="true" />
            </div>
            <h4 className="mt-3 font-heading text-sm font-semibold text-foreground">
              No comments yet
            </h4>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Start the conversation by leaving the first comment below.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {comments.map((comment) => {
              const isAuthor = comment.author.id === currentUserId;
              const canDelete = isAuthor || canAdminDelete;
              const isEditing = editingCommentId === comment.id;

              return (
                <motion.div
                  key={comment.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="rounded-xl border border-border/80 bg-background/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[11px] font-semibold text-secondary-foreground">
                        {getInitials(comment.author.username)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-mono text-xs font-semibold text-foreground">
                            @{comment.author.username}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            · {formatDateTime(comment.createdAt)}
                          </span>
                          {comment.isEdited && (
                            <span
                              title={`Edited ${formatDateTime(comment.updatedAt)}`}
                              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                            >
                              edited
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isEditing && (isAuthor || canDelete) && (
                      <div className="flex shrink-0 items-center gap-1">
                        {isAuthor && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Edit comment"
                            onClick={() => setEditingCommentId(comment.id)}
                          >
                            <RiEditLine
                              className="size-3.5 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Delete comment"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(comment);
                            }}
                          >
                            <RiDeleteBinLine
                              className="size-3.5 text-destructive/80"
                              aria-hidden="true"
                            />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <InlineEditCommentForm
                      projectId={projectId}
                      taskId={taskId}
                      comment={comment}
                      onCancel={() => setEditingCommentId(null)}
                      onSaved={() => {
                        setEditingCommentId(null);
                        onNotify?.("success", "Comment updated.");
                      }}
                      onError={(msg) => onNotify?.("error", msg)}
                    />
                  ) : (
                    <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {comment.content}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Add Comment Form */}
      <form
        onSubmit={handleSubmit(onCreateSubmit)}
        className="mt-5 border-t border-border/70 pt-4"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{formError}</p>
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="new-task-comment"
            className="text-xs font-medium text-muted-foreground"
          >
            Add a comment
          </label>
          <textarea
            id="new-task-comment"
            rows={3}
            disabled={createBusy}
            placeholder="Write a comment or share an update with your team..."
            aria-invalid={Boolean(errors.content)}
            onKeyDown={handleCreateKeyDown}
            className={cn(
              "flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
              errors.content &&
                "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
            )}
            {...register("content")}
          />
          {errors.content && (
            <p className="text-xs text-destructive">{errors.content.message}</p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-muted-foreground">
            Enter to send · Shift+Enter for new line
          </span>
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
            <span>{createBusy ? "Posting..." : "Post Comment"}</span>
          </Button>
        </div>
      </form>

      {/* Delete Comment Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Comment</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this comment by{" "}
              <span className="font-mono font-medium text-foreground">
                @{deleteTarget?.author.username}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <RiAlertLine
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{deleteError}</p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              disabled={deleteMutation.isPending}
              onClick={() => void handleConfirmDelete()}
              className="gap-2 font-medium"
            >
              {deleteMutation.isPending && (
                <RiLoader4Line className="size-4 animate-spin" />
              )}
              <span>
                {deleteMutation.isPending ? "Deleting..." : "Delete Comment"}
              </span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.section>
  );
}
