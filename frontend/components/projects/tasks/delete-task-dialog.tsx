"use client";

import * as React from "react";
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
import { useDeleteTask } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import type { ProjectTaskItem } from "@/types/dashboard";

interface DeleteTaskDialogProps {
  projectId: string;
  task: ProjectTaskItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteTaskDialog({
  projectId,
  task,
  open,
  onOpenChange,
  onDeleted,
}: DeleteTaskDialogProps) {
  const deleteMutation = useDeleteTask(projectId);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setServerError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (deleteMutation.isPending) return;
    setServerError(null);

    try {
      await deleteMutation.mutateAsync(task.id);
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to delete task. Please try again.");
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Task</DialogTitle>
          <DialogDescription>
            Are you sure you want to permanently delete{" "}
            <span className="font-medium text-foreground">
              &ldquo;{task.title}&rdquo;
            </span>
            ? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={deleteMutation.isPending}
            onClick={() => handleClose(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="lg"
            disabled={deleteMutation.isPending}
            onClick={handleConfirm}
            className="gap-2 font-medium"
          >
            {deleteMutation.isPending && (
              <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {deleteMutation.isPending ? "Deleting..." : "Delete Task"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
