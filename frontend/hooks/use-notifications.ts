"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notification.service";

export const NOTIFICATIONS_QUERY_KEY = ["notifications"] as const;
export const UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY = [
  "notifications",
  "unread-count",
] as const;

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: async () => {
      const response = await notificationService.getNotifications();
      return response.data;
    },
    enabled,
  });
}

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
    queryFn: async () => {
      const response = await notificationService.getUnreadCount();
      return response.data.unreadCount;
    },
    enabled,
  });
}

export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationService.markAsRead(notificationId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useMarkAllNotificationsAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationService.deleteNotification(notificationId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
        }),
      ]);
    },
  });
}

export function useClearAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.clearAllNotifications(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY,
        }),
      ]);
    },
  });
}
