"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  RiAlertLine,
  RiCheckDoubleLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiLoader4Line,
  RiNotification3Line,
  RiRefreshLine,
} from "@remixicon/react";
import {
  DEADLINE_BADGE_LABELS,
  formatRelativeTime,
  getNotificationDestination,
  getNotificationIcon,
} from "@/components/dashboard/notification-bell";
import { Button } from "@/components/ui/button";
import {
  useClearAllNotifications,
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/use-notifications";
import { ApiClientError } from "@/lib/api-client";
import type { NotificationItem } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export function NotificationsCenterView() {
  const router = useRouter();
  const unreadCountQuery = useUnreadNotificationCount();
  const notificationsQuery = useNotifications(true);
  const markReadMutation = useMarkNotificationAsRead();
  const markAllMutation = useMarkAllNotificationsAsRead();
  const deleteMutation = useDeleteNotification();
  const clearAllMutation = useClearAllNotifications();

  const [confirmingClearAll, setConfirmingClearAll] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const notifications = notificationsQuery.data ?? [];
  const unreadCount = unreadCountQuery.data ?? 0;

  const handleOpen = (item: NotificationItem) => {
    if (!item.isRead && !markReadMutation.isPending) {
      markReadMutation.mutate(item.id);
    }
    const destination = getNotificationDestination(item);
    if (destination) {
      router.push(destination);
    }
  };

  const handleClearAll = async () => {
    if (clearAllMutation.isPending) return;
    setFeedback(null);
    try {
      await clearAllMutation.mutateAsync();
      setConfirmingClearAll(false);
      setFeedback({ tone: "success", text: "All notifications cleared." });
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to clear notifications.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Notification Center
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review all project updates, task deadlines, comments, and review
            decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={markAllMutation.isPending || clearAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="gap-1.5"
            >
              {markAllMutation.isPending ? (
                <RiLoader4Line className="size-3.5 animate-spin" />
              ) : (
                <RiCheckDoubleLine className="size-3.5" aria-hidden="true" />
              )}
              <span>Mark all read</span>
            </Button>
          )}
          {notifications.length > 0 && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={clearAllMutation.isPending}
              onClick={() => {
                setFeedback(null);
                setConfirmingClearAll((prev) => !prev);
              }}
            >
              Clear All
            </Button>
          )}
        </div>
      </div>

      {confirmingClearAll && notifications.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs">
          <span className="font-medium text-destructive">
            Permanently clear all {notifications.length} notifications?
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={clearAllMutation.isPending}
              onClick={() => setConfirmingClearAll(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="xs"
              disabled={clearAllMutation.isPending}
              onClick={() => void handleClearAll()}
              className="gap-1.5"
            >
              {clearAllMutation.isPending && (
                <RiLoader4Line className="size-3 animate-spin" />
              )}
              <span>
                {clearAllMutation.isPending ? "Clearing..." : "Confirm"}
              </span>
            </Button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          className={cn(
            "rounded-xl border px-4 py-2.5 text-xs font-medium",
            feedback.tone === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-primary/30 bg-primary/10 text-primary"
          )}
        >
          {feedback.text}
        </div>
      )}

      {notificationsQuery.isPending ? (
        <div className="space-y-3" aria-label="Loading notifications">
          <div className="h-16 animate-pulse rounded-2xl bg-card" />
          <div className="h-16 animate-pulse rounded-2xl bg-card" />
          <div className="h-16 animate-pulse rounded-2xl bg-card" />
        </div>
      ) : notificationsQuery.isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RiAlertLine className="size-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            Unable to load notifications
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 gap-2"
            onClick={() => void notificationsQuery.refetch()}
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <RiNotification3Line className="size-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-base font-semibold text-foreground">
            You&apos;re all caught up
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            No notifications right now.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
          <ul className="divide-y divide-border/70">
            {notifications.map((item) => {
              const { Icon, className } = getNotificationIcon(item.type);
              const destination = getNotificationDestination(item);
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-start gap-3 px-5 py-4 transition-colors",
                    !item.isRead
                      ? "bg-primary/[0.04] hover:bg-primary/[0.08]"
                      : "hover:bg-muted/40"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                      className
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpen(item)}
                    className={cn(
                      "min-w-0 flex-1 text-left focus:outline-none",
                      destination ? "cursor-pointer" : "cursor-default"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.message}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                      {DEADLINE_BADGE_LABELS[item.type] && (
                        <>
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 font-medium",
                              item.type === "task_overdue"
                                ? "bg-destructive/10 text-destructive"
                                : item.type === "task_due_today"
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                  : "bg-primary/10 text-primary"
                            )}
                          >
                            {DEADLINE_BADGE_LABELS[item.type]}
                          </span>
                          <span>·</span>
                        </>
                      )}
                      {item.actor && (
                        <>
                          <span>@{item.actor.username}</span>
                          <span>·</span>
                        </>
                      )}
                      <span>{formatRelativeTime(item.createdAt)}</span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title="Mark as read"
                        disabled={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(item.id)}
                      >
                        <RiCheckLine className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      title="Delete notification"
                      disabled={deleteMutation.isPending}
                      onClick={() => deleteMutation.mutate(item.id)}
                    >
                      <RiDeleteBinLine
                        className="size-3.5 hover:text-destructive"
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
