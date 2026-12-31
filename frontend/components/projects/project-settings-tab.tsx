"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DatePicker } from "@/components/ui/date-picker";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import {
  RiAlertLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiDeleteBinLine,
  RiHistoryLine,
  RiLoader4Line,
  RiLockLine,
  RiSettings3Line,
} from "@remixicon/react";
import { PROJECT_STATUS_LABELS } from "@/components/projects/project-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteProject, useUpdateProject } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import {
  updateProjectSchema,
  type UpdateProjectFormInput,
} from "@/schemas/project.schema";
import type { ProjectDetails, ProjectRole } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function formatDate(value: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

interface ProjectSettingsTabProps {
  project: ProjectDetails;
  currentUserRole?: ProjectRole;
}

export function ProjectSettingsTab({
  project,
  currentUserRole,
}: ProjectSettingsTabProps) {
  const router = useRouter();
  const updateMutation = useUpdateProject(project.id);
  const deleteMutation = useDeleteProject();

  const canEdit =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";
  const isOwner = currentUserRole === "project_owner";

  const [saveNotice, setSaveNotice] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const defaultValues = React.useMemo<UpdateProjectFormInput>(
    () => ({
      title: project.title,
      description: project.description ?? "",
      status: project.status,
      dueDate: project.dueDate ? project.dueDate.slice(0, 10) : "",
    }),
    [project]
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateProjectFormInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues,
  });

  React.useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const busy = isSubmitting || updateMutation.isPending;

  const onSubmit = async (values: UpdateProjectFormInput) => {
    if (!canEdit || busy) return;
    setSaveNotice(null);
    try {
      const response = await updateMutation.mutateAsync(values);
      reset({
        title: response.data.title,
        description: response.data.description ?? "",
        status: response.data.status,
        dueDate: response.data.dueDate
          ? response.data.dueDate.slice(0, 10)
          : "",
      });
      setSaveNotice({
        tone: "success",
        text: "Project settings updated successfully.",
      });
    } catch (error) {
      setSaveNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to update project settings. Please try again.",
      });
    }
  };

  const handleCancelEdit = () => {
    setSaveNotice(null);
    reset(defaultValues);
  };

  const handleDeleteProject = async () => {
    if (!isOwner || deleteMutation.isPending) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(project.id);
      setDeleteOpen(false);
      router.push("/projects");
    } catch (error) {
      setDeleteError(
        error instanceof ApiClientError
          ? error.message
          : "Failed to delete project. Please try again."
      );
    }
  };

  const deleteConfirmed = confirmText.trim() === project.title;

  return (
    <div className="space-y-6">
      {/* General Project Settings */}
      <section
        aria-label="General project settings"
        className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RiSettings3Line className="size-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                General Project Settings
              </h2>
              <p className="text-xs text-muted-foreground">
                {canEdit
                  ? "Update project details, status, and target due date."
                  : "View project configuration. Only Project Owners and Admins can make changes."}
              </p>
            </div>
          </div>

          {!canEdit && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
              <RiLockLine className="size-3" aria-hidden="true" />
              <span>Read-only</span>
            </span>
          )}
        </div>

        {canEdit ? (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-5 space-y-4"
            noValidate
          >
            {saveNotice && (
              <div
                role={saveNotice.tone === "error" ? "alert" : "status"}
                className={cn(
                  "flex items-start gap-2 rounded-xl border p-3 text-xs",
                  saveNotice.tone === "success"
                    ? "border-primary/30 bg-primary/10 text-foreground"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                )}
              >
                {saveNotice.tone === "success" ? (
                  <RiCheckboxCircleLine
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <RiAlertLine
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <p>{saveNotice.text}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="settings-project-title"
                className="text-xs font-medium text-foreground"
              >
                Project Name <span className="text-destructive">*</span>
              </label>
              <input
                id="settings-project-title"
                type="text"
                disabled={busy}
                aria-invalid={Boolean(errors.title)}
                className={cn(
                  "flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  errors.title &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-project-description"
                className="text-xs font-medium text-foreground"
              >
                Description
              </label>
              <textarea
                id="settings-project-description"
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
                  htmlFor="settings-project-status"
                  className="text-xs font-medium text-foreground"
                >
                  Status
                </label>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <SelectDropdown
                      id="settings-project-status"
                      value={field.value ?? "planning"}
                      onChange={field.onChange}
                      disabled={busy}
                      invalid={Boolean(errors.status)}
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
                  htmlFor="settings-project-due-date"
                  className="text-xs font-medium text-foreground"
                >
                  Due Date
                </label>
                <Controller
                  name="dueDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      id="settings-project-due-date"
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

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-4">
              <Button
                type="button"
                variant="outline"
                size="default"
                disabled={busy || !isDirty}
                onClick={handleCancelEdit}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="default"
                disabled={busy || !isDirty}
                className="gap-2 font-medium"
              >
                {busy && <RiLoader4Line className="size-4 animate-spin" />}
                <span>{busy ? "Saving..." : "Save Changes"}</span>
              </Button>
            </div>
          </form>
        ) : (
          <dl className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-background/50 p-3.5 sm:col-span-2">
              <dt className="text-muted-foreground">Project Name</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {project.title}
              </dd>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/50 p-3.5 sm:col-span-2">
              <dt className="text-muted-foreground">Description</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {project.description?.trim() || "No description provided."}
              </dd>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="mt-1 font-mono font-medium text-foreground">
                {PROJECT_STATUS_LABELS[project.status]}
              </dd>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
              <dt className="text-muted-foreground">Due Date</dt>
              <dd className="mt-1 font-mono font-medium text-foreground">
                {formatDate(project.dueDate, "Not set")}
              </dd>
            </div>
          </dl>
        )}

        {/* Read-only Metadata */}
        <dl className="mt-5 grid gap-3 border-t border-border/70 pt-4 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-background/50 p-3">
            <dt className="text-muted-foreground">Project ID</dt>
            <dd className="mt-1 truncate font-mono text-[11px] font-medium text-foreground">
              {project.id}
            </dd>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/50 p-3">
            <dt className="inline-flex items-center gap-1 text-muted-foreground">
              <RiCalendarLine className="size-3.5" aria-hidden="true" />
              <span>Created</span>
            </dt>
            <dd className="mt-1 font-mono font-medium text-foreground">
              {formatDate(project.createdAt)}
            </dd>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/50 p-3">
            <dt className="inline-flex items-center gap-1 text-muted-foreground">
              <RiHistoryLine className="size-3.5" aria-hidden="true" />
              <span>Last Activity</span>
            </dt>
            <dd className="mt-1 font-mono font-medium text-foreground">
              {formatDate(project.lastActivityAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Danger Zone */}
      <section
        aria-label="Danger zone"
        className="rounded-2xl border border-destructive/30 bg-destructive/[0.03] p-6 shadow-2xs"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-heading text-base font-semibold text-destructive">
              Danger Zone
            </h2>
            <p className="text-sm font-medium text-foreground">
              Delete Project
            </p>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              Permanently delete this project and all associated tasks,
              submissions, comments, invitations, memberships, and activity
              history. This action cannot be undone.
            </p>
          </div>

          {isOwner ? (
            <Button
              type="button"
              variant="destructive"
              size="default"
              onClick={() => {
                setConfirmText("");
                setDeleteError(null);
                setDeleteOpen(true);
              }}
              className="shrink-0 gap-2 text-xs font-medium"
            >
              <RiDeleteBinLine className="size-4" aria-hidden="true" />
              <span>Delete Project</span>
            </Button>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
              <RiLockLine className="size-3" aria-hidden="true" />
              <span>Owner only</span>
            </span>
          )}
        </div>
      </section>

      {/* Delete Project Confirmation Dialog */}
      {isOwner && (
        <Dialog
          open={deleteOpen}
          onOpenChange={(open) => {
            if (deleteMutation.isPending) return;
            setDeleteOpen(open);
            if (!open) {
              setConfirmText("");
              setDeleteError(null);
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Project</DialogTitle>
              <DialogDescription>
                This will permanently delete{" "}
                <span className="font-semibold text-foreground">
                  {project.title}
                </span>{" "}
                and all associated tasks, submissions, comments, invitations,
                and activity records.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-3">
              {deleteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <RiAlertLine
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p>{deleteError}</p>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-delete-project-title"
                  className="text-xs font-medium text-foreground"
                >
                  Type{" "}
                  <span className="font-mono font-semibold">
                    {project.title}
                  </span>{" "}
                  to confirm
                </label>
                <input
                  id="confirm-delete-project-title"
                  type="text"
                  value={confirmText}
                  disabled={deleteMutation.isPending}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={project.title}
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-destructive focus-visible:ring-3 focus-visible:ring-destructive/25 disabled:opacity-50"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={deleteMutation.isPending}
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="lg"
                disabled={!deleteConfirmed || deleteMutation.isPending}
                onClick={() => void handleDeleteProject()}
                className="gap-2 font-medium"
              >
                {deleteMutation.isPending && (
                  <RiLoader4Line className="size-4 animate-spin" />
                )}
                <span>
                  {deleteMutation.isPending ? "Deleting..." : "Delete Project"}
                </span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
