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
import { useRemoveProjectMember } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import type { ProjectMemberDetail } from "@/types/dashboard";

interface RemoveMemberDialogProps {
  projectId: string;
  member: ProjectMemberDetail | null;
  onOpenChange: (open: boolean) => void;
  onRemoved?: (username: string) => void;
}

export function RemoveMemberDialog({
  projectId,
  member,
  onOpenChange,
  onRemoved,
}: RemoveMemberDialogProps) {
  const removeMutation = useRemoveProjectMember(projectId);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const handleConfirm = async () => {
    if (!member) return;
    setServerError(null);

    try {
      await removeMutation.mutateAsync(member.user.id);
      onOpenChange(false);
      onRemoved?.(member.user.username);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to remove member. Please try again.");
      }
    }
  };

  return (
    <Dialog open={Boolean(member)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove Project Member</DialogTitle>
          <DialogDescription>
            Are you sure you want to remove{" "}
            <span className="font-mono font-medium text-foreground">
              @{member?.user.username}
            </span>{" "}
            ({member?.user.email}) from this project? They will immediately lose
            access to project tasks and workspace details.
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
            disabled={removeMutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="lg"
            disabled={removeMutation.isPending}
            onClick={handleConfirm}
            className="gap-2 font-medium"
          >
            {removeMutation.isPending && (
              <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {removeMutation.isPending ? "Removing..." : "Remove Member"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
