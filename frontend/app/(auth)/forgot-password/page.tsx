"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiLoader4Line,
  RiMailSendLine,
} from "@remixicon/react";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormField } from "@/components/auth/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useForgotPassword } from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const forgotMutation = useForgotPassword();
  const [sentEmail, setSentEmail] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    try {
      await forgotMutation.mutateAsync(values);
      setSentEmail(values.email);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to send reset email. Please try again.");
      }
    }
  };

  const isPending = isSubmitting || forgotMutation.isPending;

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your account email and we will send you a password reset link."
      footer={
        <span>
          Remembered your password?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-primary hover:underline"
          >
            Back to Sign In
          </Link>
        </span>
      }
    >
      {sentEmail ? (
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
                Password reset email sent
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Check <span className="font-mono">{sentEmail}</span> for your
                reset link. Links expire after 15 minutes.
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
            Return to Sign In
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
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register("email")}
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
              <RiMailSendLine className="size-4" aria-hidden="true" />
            )}
            <span>{isPending ? "Sending link..." : "Send Reset Link"}</span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
