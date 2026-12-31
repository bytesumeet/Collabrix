"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiLoader4Line,
  RiMailCheckLine,
  RiMailSendLine,
} from "@remixicon/react";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormField } from "@/components/auth/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { useResendVerificationEmail, useSignUp } from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import { signUpSchema, type SignUpInput } from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

export default function SignUpPage() {
  const signUpMutation = useSignUp();
  const resendMutation = useResendVerificationEmail();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = React.useState<string | null>(null);
  const [verificationEmailSent, setVerificationEmailSent] =
    React.useState<boolean>(true);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: SignUpInput) => {
    setServerError(null);

    try {
      const response = await signUpMutation.mutateAsync(values);
      setVerificationEmailSent(response.data.emailSent !== false);
      setCreatedEmail(response.data.email);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const field = error.data?.field;
        if (field === "username" || field === "email") {
          setError(field, { message: error.message });
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError("Unable to create account. Please try again.");
      }
    }
  };

  const isPending = isSubmitting || signUpMutation.isPending;

  if (createdEmail) {
    return (
      <AuthShell
        title="Verify your email"
        description="Your Collabrix account has been created."
        footer={
          <span>
            Already verified?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </span>
        }
      >
        <div className="space-y-5">
          <div
            className={cn(
              "flex items-start gap-3 rounded-xl border p-4",
              verificationEmailSent
                ? "border-primary/25 bg-primary/10"
                : "border-amber-500/30 bg-amber-500/10"
            )}
          >
            {verificationEmailSent ? (
              <RiMailCheckLine
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
            ) : (
              <RiAlertLine
                className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1 text-sm">
              <p className="font-medium text-foreground">
                {verificationEmailSent ? (
                  <>
                    Verification email requested for{" "}
                    <span className="font-mono text-xs">{createdEmail}</span>
                  </>
                ) : (
                  <>
                    Account created, but verification email could not be sent to{" "}
                    <span className="font-mono text-xs">{createdEmail}</span>
                  </>
                )}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {verificationEmailSent
                  ? "Please open the verification link in your inbox before signing in. Links expire after 15 minutes."
                  : "Your account is saved. Use the button below to resend your verification link."}
              </p>
            </div>
          </div>

          {resendMutation.isSuccess && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs text-foreground"
            >
              <RiCheckboxCircleLine
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>A new verification email has been sent.</span>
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

          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={resendMutation.isPending}
              onClick={() => resendMutation.mutate({ email: createdEmail })}
              className="h-10 w-full gap-2"
            >
              {resendMutation.isPending ? (
                <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RiMailSendLine className="size-4 text-primary" aria-hidden="true" />
              )}
              <span>Resend verification email</span>
            </Button>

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
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      description="Get started with Collabrix using your username, email, and password."
      footer={
        <span>
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
          >
            <RiAlertLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        )}

        <FormField
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          placeholder="alex_morgan"
          hint="3–50 characters: letters, numbers, underscores, or single dots."
          error={errors.username?.message}
          {...register("username")}
        />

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
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="8+ chars with uppercase, lowercase, number, and special character (no spaces)."
          error={errors.password?.message}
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
          <span>{isPending ? "Creating account..." : "Create Account"}</span>
        </Button>
      </form>
    </AuthShell>
  );
}
