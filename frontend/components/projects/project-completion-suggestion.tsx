"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiCheckboxCircleFill,
  RiLoader4Line,
  RiSparklingLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import { useProjectTasks, useUpdateProject } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import {
  areAllProjectTasksCompleted,
  shouldSuggestProjectCompletion,
} from "@/lib/project-completion";
import { useCompletionSuggestionStore } from "@/stores/completion-suggestion.store";
import type { ProjectDetails, ProjectRole } from "@/types/dashboard";

interface ProjectCompletionSuggestionProps {
  project: ProjectDetails;
  currentUserRole?: ProjectRole;
  onCompleted?: (projectTitle: string) => void;
}

export function ProjectCompletionSuggestion({
  project,
  currentUserRole,
  onCompleted,
}: ProjectCompletionSuggestionProps) {
  const isOwnerAndPlanning =
    currentUserRole === "project_owner" && project.status === "planning";

  const tasksQuery = useProjectTasks(project.id, isOwnerAndPlanning);
  const updateProjectMutation = useUpdateProject(project.id);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const isDismissed = useCompletionSuggestionStore(
    (state) => Boolean(state.dismissedByProjectId[project.id])
  );
  const dismissProject = useCompletionSuggestionStore(
    (state) => state.dismissProject
  );
  const clearDismissal = useCompletionSuggestionStore(
    (state) => state.clearDismissal
  );

  const tasks = tasksQuery.data;
  const allCompleted = areAllProjectTasksCompleted(tasks);

  React.useEffect(() => {
    if (!isDismissed) return;
    if (project.status !== "planning") {
      clearDismissal(project.id);
      return;
    }
    if (tasks !== undefined && !allCompleted) {
      clearDismissal(project.id);
    }
  }, [isDismissed, project.id, project.status, tasks, allCompleted, clearDismissal]);

  const visible = shouldSuggestProjectCompletion({
    projectStatus: project.status,
    currentUserRole,
    tasks,
    isDismissed,
  });

  const handleConfirmComplete = async () => {
    if (updateProjectMutation.isPending) return;
    setErrorMessage(null);
    try {
      const response = await updateProjectMutation.mutateAsync({
        status: "completed",
      });
      clearDismissal(project.id);
      onCompleted?.(response.data.title);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "Failed to mark project as completed. Please try again."
      );
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="status"
          aria-live="polite"
          aria-label="Project completion suggestion"
          initial={{ opacity: 0, y: -8, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          className="rounded-2xl border border-primary/35 bg-primary/[0.06] p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <RiSparklingLine className="size-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
                  All project tasks completed!
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Great work! Every task in{" "}
                  <span className="font-medium text-foreground">
                    {project.title}
                  </span>{" "}
                  has been completed. Would you like to mark this project as
                  completed?
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
              <Button
                type="button"
                variant="outline"
                size="default"
                disabled={updateProjectMutation.isPending}
                onClick={() => {
                  setErrorMessage(null);
                  dismissProject(project.id);
                }}
                className="h-9 text-xs font-medium"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="default"
                disabled={updateProjectMutation.isPending}
                onClick={() => void handleConfirmComplete()}
                className="h-9 gap-1.5 text-xs font-medium shadow-xs"
              >
                {updateProjectMutation.isPending ? (
                  <RiLoader4Line className="size-3.5 animate-spin" />
                ) : (
                  <RiCheckboxCircleFill
                    className="size-3.5"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {updateProjectMutation.isPending
                    ? "Updating..."
                    : "Set Status to Completed"}
                </span>
              </Button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
