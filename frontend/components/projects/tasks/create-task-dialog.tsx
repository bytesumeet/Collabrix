"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DatePicker } from "@/components/ui/date-picker";
import { SelectDropdown } from "@/components/ui/select-dropdown";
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
  projectDueDate?: string | null;
  members: ProjectMemberItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (taskTitle: string) => void;
}

export function CreateTaskDialog({
  projectId,
  projectTitle,
  projectDueDate,
  members,
  open,
  onOpenChange,
  onCreated,
}: CreateTaskDialogProps) {
  const createMutation = useCreateTask(projectId);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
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

    const projectDeadlineDay = projectDueDate
      ? projectDueDate.slice(0, 10)
      : null;
    if (
      values.dueDate &&
      projectDeadlineDay &&
      values.dueDate > projectDeadlineDay
    ) {
      setError("dueDate", {
        type: "manual",
        message: `Task due date cannot be after the project deadline (${projectDeadlineDay}).`,
      });
      return;
    }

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
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <SelectDropdown
                    id="task-priority"
                    value={field.value ?? "medium"}
                    onChange={field.onChange}
                    disabled={busy}
                    options={[
                      { value: "low", label: "Low" },
                      { value: "medium", label: "Medium" },
                      { value: "high", label: "High" },
                    ]}
                  />
                )}
              />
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
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    id="task-due-date"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    minDate={new Date().toISOString().slice(0, 10)}
                    disabled={busy}
                    invalid={Boolean(errors.dueDate)}
                  />
                )}
              />
              {errors.dueDate && (
                <p className="text-xs text-destructive">
                  {errors.dueDate.message}
                </p>
              )}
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
            <Controller
              name="assignedTo"
              control={control}
              render={({ field }) => (
                <SelectDropdown
                  id="task-assignee"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  disabled={busy}
                  options={[
                    { value: "", label: "Unassigned" },
                    ...members.map((member) => ({
                      value: member.userId,
                      label: `@${member.username}`,
                    })),
                  ]}
                />
              )}
            />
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
