import { apiRequest } from "@/lib/api-client";
import type { NotificationItem } from "@/types/dashboard";

export const notificationService = {
  getNotifications: () =>
    apiRequest<NotificationItem[]>("/api/v1/notifications", {
      method: "GET",
    }),

  getUnreadCount: () =>
    apiRequest<{ unreadCount: number }>("/api/v1/notifications/unread-count", {
      method: "GET",
    }),

  markAsRead: (notificationId: string) =>
    apiRequest<{ id: string; isRead: boolean }>(
      `/api/v1/notifications/${notificationId}/read`,
      {
        method: "PATCH",
      }
    ),

  markAllAsRead: () =>
    apiRequest<{ updatedCount: number }>("/api/v1/notifications/read-all", {
      method: "PATCH",
    }),

  deleteNotification: (notificationId: string) =>
    apiRequest<{ id: string }>(`/api/v1/notifications/${notificationId}`, {
      method: "DELETE",
    }),

  clearAllNotifications: () =>
    apiRequest<{ deletedCount: number }>("/api/v1/notifications", {
      method: "DELETE",
    }),
};
