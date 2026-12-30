"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { RiAlertLine, RiLoader4Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUpdateTask } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import {
  updateTaskFormSchema,
  type UpdateTaskFormInput,
} from "@/schemas/task.schema";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskSubmissionStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

function toDateInputValue(value: string | null): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

interface EditTaskDialogProps {
  projectId: string;
  task: ProjectTaskItem;
  members: ProjectMemberItem[];
  latestSubmissionStatus?: TaskSubmissionStatus | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (updatedTask: ProjectTaskItem) => void;
}

export function EditTaskDialog({
  projectId,
  task,
  members,
  latestSubmissionStatus,
  open,
  onOpenChange,
  onUpdated,
}: EditTaskDialogProps) {
  const updateMutation = useUpdateTask(projectId, task.id);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateTaskFormInput>({
    resolver: zodResolver(updateTaskFormSchema),
    defaultValues: {
      title: task.title,
      description: task.description ?? "",
      status: task.status,
      priority: task.priority,
      assignedTo: task.assignedTo ?? "",
      dueDate: toDateInputValue(task.dueDate),
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setServerError(null);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: UpdateTaskFormInput) => {
    if (updateMutation.isPending) return;
    setServerError(null);

    try {
      const response = await updateMutation.mutateAsync(values);
      onOpenChange(false);
      onUpdated?.(response.data);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to update task. Please try again.");
      }
    }
  };

  const busy = isSubmitting || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
          <DialogDescription>
            Update task details, status, priority, assignee, or due date.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 space-y-4"
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <RiAlertLine
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{serverError}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="edit-task-title"
              className="text-sm font-medium text-foreground"
            >
              Task Title <span className="text-destructive">*</span>
            </label>
            <input
              id="edit-task-title"
              type="text"
              disabled={busy}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? "edit-task-title-error" : undefined
              }
              className={cn(
                "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
                errors.title &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("title")}
            />
            {errors.title && (
              <p id="edit-task-title-error" className="text-xs text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-task-description"
              className="text-sm font-medium text-foreground"
            >
              Description{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <textarea
              id="edit-task-description"
              rows={3}
              disabled={busy}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "edit-task-description-error" : undefined
              }
              className={cn(
                "flex w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
                errors.description &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("description")}
            />
            {errors.description && (
              <p
                id="edit-task-description-error"
                className="text-xs text-destructive"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-task-status"
                className="text-sm font-medium text-foreground"
              >
                Status
              </label>
              <select
                id="edit-task-status"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("status")}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option
                  value="completed"
                  disabled={
                    task.status !== "completed" &&
                    latestSubmissionStatus !== "approved"
                  }
                >
                  Completed
                  {task.status !== "completed" &&
                  latestSubmissionStatus !== "approved"
                    ? " (Requires approved submission)"
                    : ""}
                </option>
              </select>
              {task.status !== "completed" &&
                latestSubmissionStatus !== "approved" && (
                  <p className="text-[11px] text-muted-foreground">
                    Approve a work submission before marking this task
                    completed.
                  </p>
                )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-task-priority"
                className="text-sm font-medium text-foreground"
              >
                Priority
              </label>
              <select
                id="edit-task-priority"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("priority")}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-task-assignee"
                className="text-sm font-medium text-foreground"
              >
                Assign To
              </label>
              <select
                id="edit-task-assignee"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("assignedTo")}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    @{member.username}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-task-due-date"
                className="text-sm font-medium text-foreground"
              >
                Due Date
              </label>
              <input
                id="edit-task-due-date"
                type="date"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("dueDate")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => handleClose(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={busy}
              className="gap-2 font-medium"
            >
              {busy && (
                <RiLoader4Line
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>{busy ? "Saving..." : "Save Changes"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
