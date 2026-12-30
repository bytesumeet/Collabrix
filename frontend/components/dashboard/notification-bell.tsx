"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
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
  RiTaskLine,
  RiUserAddLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import {
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/use-notifications";
import { ApiClientError } from "@/lib/api-client";
import type { NotificationItem, NotificationType } from "@/types/dashboard";
import { cn } from "@/lib/utils";

function formatRelativeTime(value: string): string {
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

function getNotificationIcon(type: NotificationType) {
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
  }
}

function getNotificationDestination(item: NotificationItem): string | null {
  if (item.invitationId) {
    return `/invitations/${item.invitationId}`;
  }
  if (item.projectId && item.taskId) {
    return `/projects/${item.projectId}/tasks/${item.taskId}`;
  }
  if (item.type === "project_member_added" && item.projectId) {
    return `/projects/${item.projectId}/members`;
  }
  if (item.projectId) {
    return `/projects/${item.projectId}`;
  }
  return null;
}

export function NotificationBell() {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();

  const unreadCountQuery = useUnreadNotificationCount();
  const notificationsQuery = useNotifications(open);
  const markReadMutation = useMarkNotificationAsRead();
  const markAllMutation = useMarkAllNotificationsAsRead();
  const deleteMutation = useDeleteNotification();

  const unreadCount = unreadCountQuery.data ?? 0;
  const notifications = notificationsQuery.data ?? [];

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
                    disabled={markAllMutation.isPending}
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
              ) : notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <RiNotification3Line className="size-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 font-heading text-sm font-semibold text-foreground">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Notifications for invitations, tasks, comments, and reviews
                    will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {notifications.map((item) => {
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
