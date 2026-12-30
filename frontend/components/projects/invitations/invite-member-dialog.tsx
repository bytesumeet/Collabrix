"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { RiAlertLine, RiLoader4Line, RiMailSendLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateProjectInvitation } from "@/hooks/use-invitations";
import { ApiClientError } from "@/lib/api-client";
import {
  createProjectInvitationSchema,
  type CreateProjectInvitationFormInput,
} from "@/schemas/invitation.schema";
import { cn } from "@/lib/utils";

interface InviteMemberDialogProps {
  projectId: string;
  projectTitle?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvited?: (email: string, emailSent: boolean, message: string) => void;
}

export function InviteMemberDialog({
  projectId,
  projectTitle,
  open,
  onOpenChange,
  onInvited,
}: InviteMemberDialogProps) {
  const createMutation = useCreateProjectInvitation(projectId);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInvitationFormInput>({
    resolver: zodResolver(createProjectInvitationSchema),
    defaultValues: { email: "" },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
      setServerError(null);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = async (values: CreateProjectInvitationFormInput) => {
    if (createMutation.isPending) return;
    setServerError(null);

    try {
      const response = await createMutation.mutateAsync(values);
      reset();
      onOpenChange(false);
      onInvited?.(
        values.email,
        response.data.emailSent,
        response.message
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to send invitation. Please try again.");
      }
    }
  };

  const busy = isSubmitting || createMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Team Member</DialogTitle>
          <DialogDescription>
            Send a project invitation email
            {projectTitle ? ` to join ${projectTitle}` : ""}. Invited users
            must have a registered Collabrix account and join with the{" "}
            <span className="font-mono font-medium text-foreground">
              Member
            </span>{" "}
            role.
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
              htmlFor="invite-email"
              className="text-sm font-medium text-foreground"
            >
              Email Address <span className="text-destructive">*</span>
            </label>
            <input
              id="invite-email"
              type="email"
              autoComplete="email"
              placeholder="teammate@company.com"
              disabled={busy}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "invite-email-error" : undefined}
              className={cn(
                "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
                errors.email &&
                  "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
              )}
              {...register("email")}
            />
            {errors.email && (
              <p id="invite-email-error" className="text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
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
              {busy ? (
                <RiLoader4Line
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <RiMailSendLine className="size-4" aria-hidden="true" />
              )}
              <span>{busy ? "Sending..." : "Send Invitation"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
