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
import { ProjectRoleBadge } from "@/components/projects/members/project-role-badge";
import { useUpdateProjectMemberRole } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import type {
  ProjectMemberDetail,
  UpdatableProjectRole,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface ChangeMemberRoleDialogProps {
  projectId: string;
  member: ProjectMemberDetail | null;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (username: string, newRole: UpdatableProjectRole) => void;
}

const ROLE_CHOICES: {
  value: UpdatableProjectRole;
  label: string;
  description: string;
}[] = [
  {
    value: "project_admin",
    label: "Project Admin",
    description:
      "Can invite members, remove standard members, and manage project tasks.",
  },
  {
    value: "member",
    label: "Member",
    description:
      "Can view project details, collaborate on tasks, and view team members.",
  },
];

export function ChangeMemberRoleDialog({
  projectId,
  member,
  onOpenChange,
  onUpdated,
}: ChangeMemberRoleDialogProps) {
  const updateRoleMutation = useUpdateProjectMemberRole(projectId);
  const [selectedRole, setSelectedRole] = React.useState<UpdatableProjectRole>(
    () => (member?.role === "project_admin" ? "project_admin" : "member")
  );
  const [serverError, setServerError] = React.useState<string | null>(null);

  const isSameRole = member?.role === selectedRole;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member || isSameRole) return;
    setServerError(null);

    try {
      await updateRoleMutation.mutateAsync({
        targetUserId: member.user.id,
        role: selectedRole,
      });
      onOpenChange(false);
      onUpdated?.(member.user.username, selectedRole);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to update member role. Please try again.");
      }
    }
  };

  return (
    <Dialog open={Boolean(member)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change Member Role</DialogTitle>
          <DialogDescription>
            Update the project role for{" "}
            <span className="font-mono font-medium text-foreground">
              @{member?.user.username}
            </span>{" "}
            ({member?.user.email}).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {member && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs">
              <span className="font-mono text-muted-foreground">
                Current role
              </span>
              <ProjectRoleBadge role={member.role} />
            </div>
          )}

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

          <div className="space-y-2" role="radiogroup" aria-label="Select role">
            {ROLE_CHOICES.map((choice) => {
              const checked = selectedRole === choice.value;
              return (
                <label
                  key={choice.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                    checked
                      ? "border-primary/40 bg-primary/8"
                      : "border-border bg-background/60 hover:bg-muted/50"
                  )}
                >
                  <input
                    type="radio"
                    name="member-role"
                    value={choice.value}
                    checked={checked}
                    disabled={updateRoleMutation.isPending}
                    onChange={() => setSelectedRole(choice.value)}
                    className="mt-0.5 accent-primary"
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {choice.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {choice.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={updateRoleMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={updateRoleMutation.isPending || isSameRole}
              className="gap-2 font-medium"
            >
              {updateRoleMutation.isPending && (
                <RiLoader4Line
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>
                {updateRoleMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
