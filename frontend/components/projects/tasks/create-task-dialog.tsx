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
import { useCreateTask } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import {
  createTaskFormSchema,
  type CreateTaskFormInput,
} from "@/schemas/task.schema";
import type { ProjectMemberItem } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface CreateTaskDialogProps {
  projectId: string;
  projectTitle?: string;
  members: ProjectMemberItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (taskTitle: string) => void;
}

export function CreateTaskDialog({
  projectId,
  projectTitle,
  members,
  open,
  onOpenChange,
  onCreated,
}: CreateTaskDialogProps) {
  const createMutation = useCreateTask(projectId);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTaskFormInput>({
    resolver: zodResolver(createTaskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      assignedTo: "",
      dueDate: "",
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setServerError(null);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: CreateTaskFormInput) => {
    if (createMutation.isPending) return;
    setServerError(null);

    try {
      const response = await createMutation.mutateAsync(values);
      reset();
      onOpenChange(false);
      onCreated?.(response.data.title);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to create task. Please try again.");
      }
    }
  };

  const busy = isSubmitting || createMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
          <DialogDescription>
            Add a task{projectTitle ? ` to ${projectTitle}` : ""}. New tasks
            start with the{" "}
            <span className="font-mono font-medium text-foreground">To Do</span>{" "}
            status.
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
              htmlFor="task-title"
              className="text-sm font-medium text-foreground"
            >
              Task Title <span className="text-destructive">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              placeholder="e.g. Implement authentication guards"
              disabled={busy}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "task-title-error" : undefined}
              className={cn(
                "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
                errors.title &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("title")}
            />
            {errors.title && (
              <p id="task-title-error" className="text-xs text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-description"
              className="text-sm font-medium text-foreground"
            >
              Description{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <textarea
              id="task-description"
              rows={3}
              placeholder="Add acceptance criteria or implementation notes..."
              disabled={busy}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "task-description-error" : undefined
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
                id="task-description-error"
                className="text-xs text-destructive"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="task-priority"
                className="text-sm font-medium text-foreground"
              >
                Priority
              </label>
              <select
                id="task-priority"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("priority")}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="task-due-date"
                className="text-sm font-medium text-foreground"
              >
                Due Date{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <input
                id="task-due-date"
                type="date"
                disabled={busy}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                {...register("dueDate")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-assignee"
              className="text-sm font-medium text-foreground"
            >
              Assign To{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <select
              id="task-assignee"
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
              <span>{busy ? "Creating..." : "Create Task"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
