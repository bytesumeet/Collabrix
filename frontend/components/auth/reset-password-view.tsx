"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiLoader4Line,
  RiLockPasswordLine,
} from "@remixicon/react";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormField } from "@/components/auth/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useResetPassword } from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import {
  resetPasswordFormSchema,
  tokenHexSchema,
  type ResetPasswordFormInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

interface ResetPasswordViewProps {
  token: string | null;
}

export function ResetPasswordView({ token }: ResetPasswordViewProps) {
  const validToken = React.useMemo(() => {
    if (!token) return null;
    const parsed = tokenHexSchema.safeParse(token);
    return parsed.success ? parsed.data : null;
  }, [token]);

  const resetMutation = useResetPassword();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isDone, setIsDone] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetPasswordFormInput) => {
    if (!validToken) return;
    setServerError(null);

    try {
      await resetMutation.mutateAsync({
        token: validToken,
        password: values.password,
      });
      setIsDone(true);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to reset password. Please try again.");
      }
    }
  };

  const isPending = isSubmitting || resetMutation.isPending;

  return (
    <AuthShell
      title="Set a new password"
      description="Choose a strong new password for your Collabrix account."
      footer={
        <span>
          Need a new link?{" "}
          <Link
            href="/forgot-password"
            className="font-medium text-primary hover:underline"
          >
            Request password reset
          </Link>
        </span>
      }
    >
      {!validToken ? (
        <div className="space-y-5">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              {token
                ? "Invalid or malformed password reset token."
                : "Missing password reset token. Please use the link from your email."}
            </p>
          </div>

          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-10 w-full justify-center"
            )}
          >
            Request New Reset Link
          </Link>
        </div>
      ) : isDone ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/10 p-4"
          >
            <RiCheckboxCircleLine
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-foreground">
                Password reset successfully
              </p>
              <p className="text-xs text-muted-foreground">
                You can now sign in with your new password.
              </p>
            </div>
          </div>

          <Link
            href="/sign-in"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-10 w-full justify-center"
            )}
          >
            Continue to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
            >
              <RiAlertLine
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{serverError}</p>
            </div>
          )}

          <FormField
            id="password"
            label="New Password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter new password"
            hint="8+ chars with uppercase, lowercase, number, and special character (no spaces)."
            error={errors.password?.message}
            {...register("password")}
          />

          <FormField
            id="confirmPassword"
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          <Button
            type="submit"
            size="lg"
            disabled={isPending}
            className="mt-2 h-10 w-full gap-2 text-sm font-medium"
          >
            {isPending ? (
              <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RiLockPasswordLine className="size-4" aria-hidden="true" />
            )}
            <span>{isPending ? "Updating password..." : "Reset Password"}</span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
