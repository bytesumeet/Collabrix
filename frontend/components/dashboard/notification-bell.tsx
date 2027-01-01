"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlarmWarningLine,
  RiAlertLine,
  RiCalendarEventLine,
  RiChat3Line,
  RiCheckDoubleLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiFileTextLine,
  RiLoader4Line,
  RiMailSendLine,
  RiNotification3Line,
  RiRefreshLine,
  RiShieldUserLine,
  RiTaskLine,
  RiTimeLine,
  RiUserAddLine,
  RiUserUnfollowLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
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
import type { NotificationItem, NotificationType } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case "project_invitation_received":
      return {
        Icon: RiMailSendLine,
        className: "bg-primary/10 text-primary",
      };
    case "project_member_added":
      return {
        Icon: RiUserAddLine,
        className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };
    case "project_member_role_changed":
      return {
        Icon: RiShieldUserLine,
        className: "bg-primary/10 text-primary",
      };
    case "project_member_removed":
      return {
        Icon: RiUserUnfollowLine,
        className: "bg-destructive/10 text-destructive",
      };
    case "task_assigned":
    case "task_assignment_changed":
    case "task_status_changed":
      return {
        Icon: RiTaskLine,
        className: "bg-primary/10 text-primary",
      };
    case "task_comment_added":
      return {
        Icon: RiChat3Line,
        className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      };
    case "task_submission_received":
      return {
        Icon: RiFileTextLine,
        className: "bg-primary/10 text-primary",
      };
    case "task_submission_approved":
      return {
        Icon: RiCheckDoubleLine,
        className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };
    case "task_submission_changes_requested":
      return {
        Icon: RiErrorWarningLine,
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
    case "task_due_tomorrow":
      return {
        Icon: RiCalendarEventLine,
        className: "bg-primary/10 text-primary",
      };
    case "task_due_today":
      return {
        Icon: RiTimeLine,
        className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
    case "task_overdue":
      return {
        Icon: RiAlarmWarningLine,
        className: "bg-destructive/10 text-destructive",
      };
  }
}

export const DEADLINE_BADGE_LABELS: Partial<Record<NotificationType, string>> = {
  task_due_tomorrow: "Due Tomorrow",
  task_due_today: "Due Today",
  task_overdue: "Overdue",
};

export function getNotificationDestination(item: NotificationItem): string | null {
  if (item.invitationId) {
    return `/invitations/${item.invitationId}`;
  }
  if (item.projectId && item.taskId) {
    return `/projects/${item.projectId}/tasks/${item.taskId}`;
  }
  if (
    (item.type === "project_member_added" ||
      item.type === "project_member_role_changed") &&
    item.projectId
  ) {
    return `/projects/${item.projectId}/members`;
  }
  if (item.type === "project_member_removed") {
    return null;
  }
  if (item.projectId) {
    return `/projects/${item.projectId}`;
  }
  return null;
}

export function NotificationBell() {
  const [open, setOpen] = React.useState(false);
  const [confirmingClearAll, setConfirmingClearAll] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();

  const unreadCountQuery = useUnreadNotificationCount();
  const notificationsQuery = useNotifications(open);
  const markReadMutation = useMarkNotificationAsRead();
  const markAllMutation = useMarkAllNotificationsAsRead();
  const deleteMutation = useDeleteNotification();
  const clearAllMutation = useClearAllNotifications();

  const unreadCount = unreadCountQuery.data ?? 0;
  const notifications = React.useMemo(
    () => notificationsQuery.data ?? [],
    [notificationsQuery.data]
  );

  const unreadNotifications = React.useMemo(
    () => notifications.filter((item) => !item.isRead),
    [notifications]
  );

  const latestNotifications = React.useMemo(() => {
    return [...unreadNotifications]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  }, [unreadNotifications]);

  const handleConfirmClearAll = async () => {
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

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.isRead && !markReadMutation.isPending) {
      markReadMutation.mutate(item.id);
    }
    const destination = getNotificationDestination(item);
    setOpen(false);
    if (destination) {
      router.push(destination);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Notifications"
        onClick={() => setOpen((prev) => !prev)}
        className="relative text-muted-foreground hover:text-foreground"
      >
        <RiNotification3Line className="size-4.5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold text-primary-foreground shadow-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notification center"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm origin-top-right overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl sm:w-96"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-sm font-semibold text-foreground">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={markAllMutation.isPending || clearAllMutation.isPending}
                    onClick={() => markAllMutation.mutate()}
                    className="gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {markAllMutation.isPending ? (
                      <RiLoader4Line className="size-3 animate-spin" />
                    ) : (
                      <RiCheckDoubleLine
                        className="size-3.5"
                        aria-hidden="true"
                      />
                    )}
                    <span>Mark all read</span>
                  </Button>
                )}
                {notifications.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={clearAllMutation.isPending}
                    onClick={() => {
                      setFeedback(null);
                      setConfirmingClearAll((prev) => !prev);
                    }}
                    className="text-[11px] text-destructive/90 hover:bg-destructive/10 hover:text-destructive"
                  >
                    Clear All
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Refresh notifications"
                  disabled={notificationsQuery.isFetching}
                  onClick={() => {
                    void notificationsQuery.refetch();
                    void unreadCountQuery.refetch();
                  }}
                >
                  <RiRefreshLine
                    className={cn(
                      "size-3.5 text-muted-foreground",
                      notificationsQuery.isFetching && "animate-spin"
                    )}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>

            {confirmingClearAll && notifications.length > 0 && (
              <div className="flex items-center justify-between gap-2 border-b border-destructive/20 bg-destructive/10 px-4 py-2.5 text-xs">
                <span className="font-medium text-destructive">
                  Clear all notifications?
                </span>
                <div className="flex items-center gap-1.5">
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
                    onClick={() => void handleConfirmClearAll()}
                    className="gap-1"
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
                  "border-b px-4 py-2 text-xs font-medium",
                  feedback.tone === "error"
                    ? "border-destructive/20 bg-destructive/10 text-destructive"
                    : "border-primary/20 bg-primary/10 text-primary"
                )}
              >
                {feedback.text}
              </div>
            )}

            {/* Body */}
            <div className="max-h-96 overflow-y-auto">
              {notificationsQuery.isPending ? (
                <div
                  className="space-y-2 p-3"
                  aria-label="Loading notifications"
                >
                  <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                  <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                  <div className="h-14 animate-pulse rounded-xl bg-muted/60" />
                </div>
              ) : notificationsQuery.isError ? (
                <div className="p-4 text-center">
                  <div className="mx-auto flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <RiAlertLine className="size-4.5" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-xs text-destructive">
                    {notificationsQuery.error instanceof ApiClientError
                      ? notificationsQuery.error.message
                      : "Unable to load notifications."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => void notificationsQuery.refetch()}
                    className="mt-3 gap-1.5"
                  >
                    <RiRefreshLine className="size-3" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                </div>
              ) : unreadNotifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <RiNotification3Line className="size-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {notifications.length > 0
                      ? "All notifications have been read. View history in Notifications."
                      : "Notifications for invitations, tasks, comments, and reviews will appear here."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {latestNotifications.map((item) => {
                    const { Icon, className } = getNotificationIcon(item.type);
                    const destination = getNotificationDestination(item);

                    return (
                      <li
                        key={item.id}
                        className={cn(
                          "group relative flex items-start gap-3 px-4 py-3 transition-colors",
                          !item.isRead
                            ? "bg-primary/[0.04] hover:bg-primary/[0.08]"
                            : "hover:bg-accent/50"
                        )}
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                            className
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenNotification(item)}
                          className={cn(
                            "min-w-0 flex-1 text-left focus:outline-none",
                            destination ? "cursor-pointer" : "cursor-default"
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {item.title}
                            </p>
                            {!item.isRead && (
                              <span
                                aria-label="Unread"
                                className="size-1.5 shrink-0 rounded-full bg-primary"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {item.message}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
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

                        <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          {!item.isRead && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              title="Mark as read"
                              aria-label="Mark notification as read"
                              disabled={markReadMutation.isPending}
                              onClick={(e) => {
                                e.stopPropagation();
                                markReadMutation.mutate(item.id);
                              }}
                            >
                              <RiCheckLine
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="Delete notification"
                            aria-label="Delete notification"
                            disabled={deleteMutation.isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteMutation.mutate(item.id);
                            }}
                          >
                            <RiDeleteBinLine
                              className="size-3.5 text-muted-foreground hover:text-destructive"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border/70 bg-muted/20 px-4 py-2.5">
              <span className="font-mono text-[11px] text-muted-foreground">
                {unreadNotifications.length > 5
                  ? `Showing 5 of ${unreadNotifications.length} unread`
                  : `${unreadNotifications.length} unread`}
              </span>
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-primary transition-colors hover:underline"
              >
                View All
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
