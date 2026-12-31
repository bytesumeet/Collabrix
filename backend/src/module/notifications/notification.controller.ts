import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiResponse } from "../../utils/apiResponse.util";
import {
  clearAllNotificationsService,
  deleteNotificationService,
  getUnreadNotificationCountService,
  getUserNotificationsService,
  markAllNotificationsAsReadService,
  markNotificationAsReadService,
} from "./notification.service";
import {
  notificationIdParamSchema,
  parseValidatedParams,
} from "./notification.validation";

export const getUserNotifications = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const notifications = await getUserNotificationsService(user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Notifications fetched successfully",
      notifications,
    ),
    STATUS_CODES.OK,
  );
};

export const getUnreadNotificationCount = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const data = await getUnreadNotificationCountService(user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Unread notification count fetched successfully",
      data,
    ),
    STATUS_CODES.OK,
  );
};

export const markNotificationAsRead = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { notificationId } = parseValidatedParams(c, notificationIdParamSchema);
  const data = await markNotificationAsReadService(notificationId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Notification marked as read", data),
    STATUS_CODES.OK,
  );
};

export const markAllNotificationsAsRead = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const data = await markAllNotificationsAsReadService(user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "All notifications marked as read", data),
    STATUS_CODES.OK,
  );
};

export const deleteNotification = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { notificationId } = parseValidatedParams(c, notificationIdParamSchema);
  const data = await deleteNotificationService(notificationId, user.id);

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Notification deleted successfully", data),
    STATUS_CODES.OK,
  );
};

export const clearAllNotifications = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const data = await clearAllNotificationsService(user.id);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "All notifications cleared successfully",
      data,
    ),
    STATUS_CODES.OK,
  );
};
