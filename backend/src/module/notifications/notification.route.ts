import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  clearAllNotifications,
  deleteNotification,
  getUnreadNotificationCount,
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notification.controller";

export const notificationRouter = new Hono();

notificationRouter.use("*", authMiddleware);

notificationRouter.get("/", getUserNotifications);
notificationRouter.get("/unread-count", getUnreadNotificationCount);
notificationRouter.patch("/read-all", markAllNotificationsAsRead);
notificationRouter.patch("/:notificationId/read", markNotificationAsRead);
notificationRouter.delete("/", clearAllNotifications);
notificationRouter.delete("/:notificationId", deleteNotification);
