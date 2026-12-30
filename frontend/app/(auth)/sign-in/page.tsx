"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { Button } from "@/components/ui/button";
import { useResendVerificationEmail, useSignIn } from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import { signInSchema, type SignInInput } from "@/schemas/auth.schema";

function SignInFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";
  const signInMutation = useSignIn();
  const resendMutation = useResendVerificationEmail();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = React.useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: SignInInput) => {
    setServerError(null);
    setNeedsVerification(false);
    resendMutation.reset();

    try {
      await signInMutation.mutateAsync(values);
      router.push(nextPath);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
        if (error.statusCode === 403) {
          setNeedsVerification(true);
        }
      } else {
        setServerError("Unable to sign in. Please try again.");
      }
    }
  };

  const handleResendVerification = async () => {
    const email = getValues("email").trim().toLowerCase();
    if (!email) return;

    try {
      await resendMutation.mutateAsync({ email });
    } catch {
      // Handled via resendMutation.error
    }
  };

  const isPending = isSubmitting || signInMutation.isPending;

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to your Collabrix account with your email and password."
      footer={
        <span>
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-primary hover:underline"
          >
            Create one
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <div className="flex items-start gap-2">
              <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-medium">{serverError}</p>
                {needsVerification && (
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resendMutation.isPending}
                      onClick={handleResendVerification}
                      className="h-7 gap-1.5 border-destructive/30 bg-background text-foreground hover:bg-muted"
                    >
                      {resendMutation.isPending ? (
                        <RiLoader4Line className="size-3.5 animate-spin" />
                      ) : (
                        <RiMailSendLine className="size-3.5 text-primary" />
                      )}
                      <span>Resend verification email</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {resendMutation.isSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3.5 text-xs text-foreground"
          >
            <RiCheckboxCircleLine
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>Verification email sent. Please check your inbox.</p>
          </div>
        )}

        {resendMutation.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              {resendMutation.error instanceof ApiClientError
                ? resendMutation.error.message
                : "Failed to resend verification email."}
            </p>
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

        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          labelAction={
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          }
          {...register("password")}
        />

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="mt-2 h-10 w-full gap-2 text-sm font-medium"
        >
          {isPending && (
            <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isPending ? "Signing in..." : "Sign In"}</span>
        </Button>
      </form>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <React.Suspense fallback={null}>
      <SignInFormContent />
    </React.Suspense>
  );
}
