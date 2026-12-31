"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DatePicker } from "@/components/ui/date-picker";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { RiAlertLine, RiLoader4Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api-client";
import {
  createProjectSchema,
  type CreateProjectFormInput,
} from "@/schemas/project.schema";
import { cn } from "@/lib/utils";

interface ProjectFormProps {
  onSubmitProject: (values: CreateProjectFormInput) => Promise<void>;
  onCancel: () => void;
  isPending: boolean;
}

export function ProjectForm({
  onSubmitProject,
  onCancel,
  isPending,
}: ProjectFormProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectFormInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "planning",
      dueDate: "",
    },
  });

  const handleFormSubmit = async (values: CreateProjectFormInput) => {
    setServerError(null);
    try {
      await onSubmitProject(values);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const field = error.data?.field;
        if (
          field === "title" ||
          field === "description" ||
          field === "status" ||
          field === "dueDate"
        ) {
          setError(field, { message: error.message });
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError("Failed to create project. Please try again.");
      }
    }
  };

  const busy = isPending || isSubmitting;

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="mt-4 space-y-4"
      noValidate
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{serverError}</p>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="project-title"
          className="text-sm font-medium text-foreground"
        >
          Project Name <span className="text-destructive">*</span>
        </label>
        <input
          id="project-title"
          type="text"
          placeholder="e.g. Q4 Product Launch"
          disabled={busy}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "project-title-error" : undefined}
          className={cn(
            "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
            errors.title &&
              "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
          )}
          {...register("title")}
        />
        {errors.title && (
          <p id="project-title-error" className="text-xs text-destructive">
            {errors.title.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="project-description"
          className="text-sm font-medium text-foreground"
        >
          Description{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (optional)
          </span>
        </label>
        <textarea
          id="project-description"
          rows={3}
          placeholder="Describe the goals or scope of this project..."
          disabled={busy}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "project-description-error" : undefined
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
            id="project-description-error"
            className="text-xs text-destructive"
          >
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="project-status"
            className="text-sm font-medium text-foreground"
          >
            Status
          </label>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <SelectDropdown
                id="project-status"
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
            <p className="text-xs text-destructive">{errors.status.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="project-due-date"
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
                id="project-due-date"
                value={field.value ?? ""}
                onChange={field.onChange}
                minDate={new Date().toISOString().slice(0, 10)}
                disabled={busy}
                invalid={Boolean(errors.dueDate)}
              />
            )}
          />
          {errors.dueDate && (
            <p className="text-xs text-destructive">{errors.dueDate.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={busy}
          onClick={onCancel}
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
            <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
          )}
          <span>{busy ? "Creating..." : "Create Project"}</span>
        </Button>
      </div>
    </form>
  );
}
