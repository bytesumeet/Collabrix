"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion } from "motion/react";
import {
  RiAlertLine,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiLoader4Line,
  RiLockPasswordLine,
  RiLogoutBoxRLine,
  RiMailCheckLine,
  RiRefreshLine,
  RiShieldCheckLine,
  RiUserLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import {
  useChangePassword,
  useCurrentUser,
  useSignOut,
  useUpdateProfile,
} from "@/hooks/use-auth";
import { ApiClientError } from "@/lib/api-client";
import {
  changePasswordFormSchema,
  updateProfileSchema,
  type ChangePasswordFormInput,
  type UpdateProfileInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

function formatMemberSince(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function ProfileSettingsView() {
  const router = useRouter();
  const userQuery = useCurrentUser();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const signOutMutation = useSignOut();

  const [logoutError, setLogoutError] = React.useState<string | null>(null);

  const [profileNotice, setProfileNotice] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [passwordNotice, setPasswordNotice] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const profileForm = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      username: userQuery.data?.username ?? "",
    },
  });

  const passwordForm = useForm<ChangePasswordFormInput>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      previousPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  React.useEffect(() => {
    if (userQuery.data) {
      profileForm.reset({ username: userQuery.data.username });
    }
  }, [userQuery.data, profileForm]);

  const onProfileSubmit = async (values: UpdateProfileInput) => {
    if (updateProfileMutation.isPending) return;
    setProfileNotice(null);
    try {
      await updateProfileMutation.mutateAsync(values);
      setProfileNotice({
        tone: "success",
        text: "Your profile has been updated.",
      });
    } catch (error) {
      setProfileNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to update profile. Please try again.",
      });
    }
  };

  const onPasswordSubmit = async (values: ChangePasswordFormInput) => {
    if (changePasswordMutation.isPending) return;
    setPasswordNotice(null);
    try {
      await changePasswordMutation.mutateAsync({
        previousPassword: values.previousPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset({
        previousPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      setPasswordNotice({
        tone: "success",
        text: "Password updated successfully. Existing refresh sessions were invalidated.",
      });
    } catch (error) {
      setPasswordNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to change password. Please try again.",
      });
    }
  };

  if (userQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading account settings">
        <div className="h-20 animate-pulse rounded-2xl bg-muted/60" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-80 animate-pulse rounded-2xl bg-muted/60" />
        </div>
      </div>
    );
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 px-6 py-12 text-center"
      >
        <RiAlertLine className="size-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-lg font-semibold text-foreground">
          Unable to load account settings
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {userQuery.error instanceof ApiClientError
            ? userQuery.error.message
            : "Please try again."}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void userQuery.refetch()}
          className="mt-5 gap-1.5"
        >
          <RiRefreshLine className="size-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  const user = userQuery.data;
  const profileBusy =
    profileForm.formState.isSubmitting || updateProfileMutation.isPending;
  const passwordBusy =
    passwordForm.formState.isSubmitting || changePasswordMutation.isPending;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
        className="space-y-1"
      >
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your account information and security preferences.
        </p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Information */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04, ease: EASE_OUT_EXPO }}
          aria-label="Profile information"
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
        >
          <div className="flex items-center gap-2.5 border-b border-border/70 pb-4">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RiUserLine className="size-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                Profile Information
              </h2>
              <p className="text-xs text-muted-foreground">
                Update your public username and review account details.
              </p>
            </div>
          </div>

          <form
            onSubmit={profileForm.handleSubmit(onProfileSubmit)}
            className="mt-5 space-y-4"
            noValidate
          >
            {profileNotice && (
              <div
                role={profileNotice.tone === "error" ? "alert" : "status"}
                className={cn(
                  "flex items-start gap-2 rounded-xl border p-3 text-xs",
                  profileNotice.tone === "success"
                    ? "border-primary/30 bg-primary/10 text-foreground"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                )}
              >
                {profileNotice.tone === "success" ? (
                  <RiCheckboxCircleLine
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <RiAlertLine
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <p>{profileNotice.text}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="settings-username"
                className="text-xs font-medium text-foreground"
              >
                Username <span className="text-destructive">*</span>
              </label>
              <input
                id="settings-username"
                type="text"
                disabled={profileBusy}
                aria-invalid={Boolean(profileForm.formState.errors.username)}
                placeholder="your_username"
                className={cn(
                  "flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  profileForm.formState.errors.username &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...profileForm.register("username")}
              />
              {profileForm.formState.errors.username && (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-email"
                className="text-xs font-medium text-foreground"
              >
                Email Address
              </label>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/40 px-3.5 py-2.5 text-sm text-muted-foreground">
                <span className="truncate font-mono text-xs text-foreground">
                  {user.email}
                </span>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                    user.isEmailVerified
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  )}
                >
                  <RiMailCheckLine className="size-3" aria-hidden="true" />
                  <span>{user.isEmailVerified ? "Verified" : "Unverified"}</span>
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Email addresses are verified and cannot be changed directly.
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 bg-background/50 p-3.5 text-xs sm:grid-cols-2">
              <div>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <RiCalendarLine className="size-3.5" aria-hidden="true" />
                  <span>Member Since</span>
                </span>
                <p className="mt-1 font-mono font-medium text-foreground">
                  {formatMemberSince(user.createdAt)}
                </p>
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <RiShieldCheckLine className="size-3.5" aria-hidden="true" />
                  <span>Account ID</span>
                </span>
                <p className="mt-1 truncate font-mono text-[11px] font-medium text-foreground">
                  {user.id}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                size="default"
                disabled={profileBusy}
                className="gap-2 text-xs font-medium"
              >
                {profileBusy && <RiLoader4Line className="size-3.5 animate-spin" />}
                <span>{profileBusy ? "Saving..." : "Save Profile"}</span>
              </Button>
            </div>
          </form>
        </motion.section>

        {/* Change Password */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08, ease: EASE_OUT_EXPO }}
          aria-label="Change password"
          className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
        >
          <div className="flex items-center gap-2.5 border-b border-border/70 pb-4">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RiLockPasswordLine className="size-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold text-card-foreground">
                Change Password
              </h2>
              <p className="text-xs text-muted-foreground">
                Use a strong password you don&apos;t use elsewhere.
              </p>
            </div>
          </div>

          <form
            onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
            className="mt-5 space-y-4"
            noValidate
          >
            {passwordNotice && (
              <div
                role={passwordNotice.tone === "error" ? "alert" : "status"}
                className={cn(
                  "flex items-start gap-2 rounded-xl border p-3 text-xs",
                  passwordNotice.tone === "success"
                    ? "border-primary/30 bg-primary/10 text-foreground"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                )}
              >
                {passwordNotice.tone === "success" ? (
                  <RiCheckboxCircleLine
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <RiAlertLine
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <p>{passwordNotice.text}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="current-password"
                className="text-xs font-medium text-foreground"
              >
                Current Password <span className="text-destructive">*</span>
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                disabled={passwordBusy}
                aria-invalid={Boolean(
                  passwordForm.formState.errors.previousPassword
                )}
                placeholder="Enter current password"
                className={cn(
                  "flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  passwordForm.formState.errors.previousPassword &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...passwordForm.register("previousPassword")}
              />
              {passwordForm.formState.errors.previousPassword && (
                <p className="text-xs text-destructive">
                  {passwordForm.formState.errors.previousPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-medium text-foreground"
              >
                New Password <span className="text-destructive">*</span>
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                disabled={passwordBusy}
                aria-invalid={Boolean(passwordForm.formState.errors.newPassword)}
                placeholder="Enter new password"
                className={cn(
                  "flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  passwordForm.formState.errors.newPassword &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...passwordForm.register("newPassword")}
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="text-xs text-destructive">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-new-password"
                className="text-xs font-medium text-foreground"
              >
                Confirm New Password <span className="text-destructive">*</span>
              </label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                disabled={passwordBusy}
                aria-invalid={Boolean(
                  passwordForm.formState.errors.confirmNewPassword
                )}
                placeholder="Re-enter new password"
                className={cn(
                  "flex h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50",
                  passwordForm.formState.errors.confirmNewPassword &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
                )}
                {...passwordForm.register("confirmNewPassword")}
              />
              {passwordForm.formState.errors.confirmNewPassword && (
                <p className="text-xs text-destructive">
                  {passwordForm.formState.errors.confirmNewPassword.message}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                size="default"
                disabled={passwordBusy}
                className="gap-2 text-xs font-medium"
              >
                {passwordBusy && (
                  <RiLoader4Line className="size-3.5 animate-spin" />
                )}
                <span>
                  {passwordBusy ? "Updating..." : "Update Password"}
                </span>
              </Button>
            </div>
          </form>
        </motion.section>
      </div>

      {/* Session / Log Out */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.14, ease: EASE_OUT_EXPO }}
        aria-label="Session"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <h2 className="font-heading text-base font-semibold text-card-foreground">
            Session
          </h2>
          <p className="text-xs text-muted-foreground">
            Sign out of your account on this device.
          </p>
          {logoutError && (
            <p role="alert" className="text-xs text-destructive">
              {logoutError}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={signOutMutation.isPending}
          onClick={async () => {
            setLogoutError(null);
            try {
              await signOutMutation.mutateAsync();
              router.replace("/sign-in");
            } catch (error) {
              setLogoutError(
                error instanceof ApiClientError
                  ? error.message
                  : "Unable to sign out right now. Please try again."
              );
            }
          }}
          className="gap-2 border-destructive/30 text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          {signOutMutation.isPending ? (
            <RiLoader4Line className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <RiLogoutBoxRLine className="size-4" aria-hidden="true" />
          )}
          <span>{signOutMutation.isPending ? "Signing out..." : "Logout"}</span>
        </Button>
      </motion.section>
    </div>
  );
}
