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
import { useUpdateProject } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import {
  updateProjectSchema,
  type UpdateProjectFormInput,
} from "@/schemas/project.schema";
import type { ProjectDetails } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface EditProjectDialogProps {
  project: ProjectDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (title: string) => void;
}

export function EditProjectDialog({
  project,
  open,
  onOpenChange,
  onUpdated,
}: EditProjectDialogProps) {
  const updateProjectMutation = useUpdateProject(project.id);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProjectFormInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: {
      title: project.title,
      description: project.description ?? "",
      status: project.status,
      dueDate: project.dueDate ? project.dueDate.slice(0, 10) : "",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      title: project.title,
      description: project.description ?? "",
      status: project.status,
      dueDate: project.dueDate ? project.dueDate.slice(0, 10) : "",
    });
  }, [open, project, reset]);

  const busy = isSubmitting || updateProjectMutation.isPending;

  const handleOpenChange = (next: boolean) => {
    if (busy) return;
    setServerError(null);
    onOpenChange(next);
  };

  const onSubmit = async (values: UpdateProjectFormInput) => {
    if (busy) return;
    setServerError(null);
    try {
      const response = await updateProjectMutation.mutateAsync(values);
      onOpenChange(false);
      onUpdated?.(response.data.title);
    } catch (error) {
      setServerError(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update project details. Please try again."
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Project Details</DialogTitle>
          <DialogDescription>
            Update the project title, description, status, or target due date.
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
              htmlFor="edit-project-title"
              className="text-xs font-medium text-foreground"
            >
              Project Name <span className="text-destructive">*</span>
            </label>
            <input
              id="edit-project-title"
              type="text"
              disabled={busy}
              aria-invalid={Boolean(errors.title)}
              placeholder="e.g. Collabrix v1.0"
              className={cn(
                "flex h-9 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                errors.title &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-project-description"
              className="text-xs font-medium text-foreground"
            >
              Description
            </label>
            <textarea
              id="edit-project-description"
              rows={3}
              disabled={busy}
              aria-invalid={Boolean(errors.description)}
              placeholder="Describe the goals and scope of this project..."
              className={cn(
                "flex w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                errors.description &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-project-status"
                className="text-xs font-medium text-foreground"
              >
                Status
              </label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <SelectDropdown
                    id="edit-project-status"
                    value={field.value ?? "planning"}
                    onChange={field.onChange}
                    disabled={busy}
                    invalid={Boolean(errors.status)}
                    className="h-9"
                    options={[
                      { value: "planning", label: "Planning" },
                      { value: "on_hold", label: "On Hold" },
                      { value: "completed", label: "Completed" },
                    ]}
                  />
                )}
              />
              {errors.status && (
                <p className="text-xs text-destructive">
                  {errors.status.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-project-due-date"
                className="text-xs font-medium text-foreground"
              >
                Due Date
              </label>
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    id="edit-project-due-date"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    minDate={new Date().toISOString().slice(0, 10)}
                    disabled={busy}
                    invalid={Boolean(errors.dueDate)}
                    className="h-9"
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

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={busy}
              className="gap-2 font-medium"
            >
              {busy && <RiLoader4Line className="size-4 animate-spin" />}
              <span>{busy ? "Saving..." : "Save Changes"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
