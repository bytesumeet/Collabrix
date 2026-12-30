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
import {
  useResendVerificationEmail,
  useVerifyEmail,
} from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import {
  resendVerificationSchema,
  tokenHexSchema,
  type ResendVerificationInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

interface VerifyEmailViewProps {
  token: string | null;
}

export function VerifyEmailView({ token }: VerifyEmailViewProps) {
  const validToken = React.useMemo(() => {
    if (!token) return null;
    const parsed = tokenHexSchema.safeParse(token);
    return parsed.success ? parsed.data : null;
  }, [token]);

  const verifyQuery = useVerifyEmail(validToken);
  const resendMutation = useResendVerificationEmail();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationInput>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: "" },
  });

  const onResendSubmit = async (values: ResendVerificationInput) => {
    await resendMutation.mutateAsync(values).catch(() => {});
  };

  const isInvalidTokenFormat = Boolean(token) && !validToken;

  return (
    <AuthShell
      title="Email verification"
      description="Confirm your email address to activate your Collabrix workspace access."
      footer={
        <span>
          Ready to sign in?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-primary hover:underline"
          >
            Go to Sign In
          </Link>
        </span>
      }
    >
      {validToken && verifyQuery.isLoading && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <RiLoader4Line
            className="size-8 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            Verifying your email address...
          </p>
        </div>
      )}

      {validToken && verifyQuery.isSuccess && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/10 p-4">
            <RiCheckboxCircleLine
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-foreground">
                Email verified successfully
              </p>
              <p className="text-xs text-muted-foreground">
                Your account ({verifyQuery.data.data.email}) is now active. You
                can sign in to Collabrix.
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
            Sign In to Collabrix
          </Link>
        </div>
      )}

      {(!token || isInvalidTokenFormat || verifyQuery.isError) && (
        <div className="space-y-5">
          {(isInvalidTokenFormat || verifyQuery.isError) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
            >
              <RiAlertLine
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                {isInvalidTokenFormat
                  ? "Invalid verification token."
                  : verifyQuery.error instanceof ApiClientError
                    ? verifyQuery.error.message
                    : "Verification link is invalid or has expired."}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onResendSubmit)}
            className="space-y-4"
            noValidate
          >
            <p className="text-xs leading-relaxed text-muted-foreground">
              Enter your email address below to receive a fresh verification
              link.
            </p>

            {resendMutation.isSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs text-foreground"
              >
                <RiCheckboxCircleLine
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>Verification email sent successfully.</span>
              </div>
            )}

            {resendMutation.isError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {resendMutation.error instanceof ApiClientError
                    ? resendMutation.error.message
                    : "Failed to resend verification email."}
                </span>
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
              disabled={isSubmitting || resendMutation.isPending}
              className="h-10 w-full gap-2 text-sm font-medium"
            >
              {isSubmitting || resendMutation.isPending ? (
                <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RiMailSendLine className="size-4" aria-hidden="true" />
              )}
              <span>Resend Verification Email</span>
            </Button>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
