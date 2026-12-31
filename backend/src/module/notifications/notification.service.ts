import { and, count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { STATUS_CODES, type NotificationType } from "../../constants";
import { db } from "../../db";
import { notificationsTable } from "../../db/schema/notification.schema";
import { usersTable } from "../../db/schema/user.schema";
import { ApiError } from "../../utils/apiError.util";
import { realtimeHub } from "../realtime/realtime.hub";

const actorUsers = alias(usersTable, "notification_actor_users");

type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface CreateNotificationInput {
  recipientId: string;
  actorId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  projectId?: string | null;
  taskId?: string | null;
  invitationId?: string | null;
  submissionId?: string | null;
}

export async function emitNotificationsCreated(
  notifications: Array<{ id: string; recipientId: string; type: string }>,
) {
  await Promise.allSettled(
    notifications.map((item) =>
      realtimeHub.emitToUser(item.recipientId, "notification:created", {
        notificationId: item.id,
        type: item.type,
      }),
    ),
  );
}

export async function createNotification(
  executor: DbOrTx,
  input: CreateNotificationInput,
) {
  if (input.actorId && input.recipientId === input.actorId) {
    return null;
  }

  const [created] = await executor
    .insert(notificationsTable)
    .values({
      recipientId: input.recipientId,
      actorId: input.actorId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      projectId: input.projectId ?? null,
      taskId: input.taskId ?? null,
      invitationId: input.invitationId ?? null,
      submissionId: input.submissionId ?? null,
    })
    .returning();

  return created;
}

export async function createNotifications(
  executor: DbOrTx,
  inputs: CreateNotificationInput[],
) {
  const filtered = inputs.filter(
    (item) => !(item.actorId && item.recipientId === item.actorId),
  );

  if (filtered.length === 0) {
    return [];
  }

  return executor
    .insert(notificationsTable)
    .values(
      filtered.map((item) => ({
        recipientId: item.recipientId,
        actorId: item.actorId ?? null,
        type: item.type,
        title: item.title,
        message: item.message,
        projectId: item.projectId ?? null,
        taskId: item.taskId ?? null,
        invitationId: item.invitationId ?? null,
        submissionId: item.submissionId ?? null,
      })),
    )
    .returning();
}

export async function getUserNotificationsService(userId: string) {
  const rows = await db
    .select({
      id: notificationsTable.id,
      recipientId: notificationsTable.recipientId,
      type: notificationsTable.type,
      title: notificationsTable.title,
      message: notificationsTable.message,
      projectId: notificationsTable.projectId,
      taskId: notificationsTable.taskId,
      invitationId: notificationsTable.invitationId,
      submissionId: notificationsTable.submissionId,
      isRead: notificationsTable.isRead,
      createdAt: notificationsTable.createdAt,
      actorId: actorUsers.id,
      actorUsername: actorUsers.username,
    })
    .from(notificationsTable)
    .leftJoin(actorUsers, eq(notificationsTable.actorId, actorUsers.id))
    .where(eq(notificationsTable.recipientId, userId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  return rows.map((row) => ({
    id: row.id,
    recipientId: row.recipientId,
    type: row.type,
    title: row.title,
    message: row.message,
    projectId: row.projectId,
    taskId: row.taskId,
    invitationId: row.invitationId,
    submissionId: row.submissionId,
    isRead: row.isRead,
    createdAt: row.createdAt,
    actor:
      row.actorId && row.actorUsername
        ? {
            id: row.actorId,
            username: row.actorUsername,
          }
        : null,
  }));
}

export async function getUnreadNotificationCountService(userId: string) {
  const [result] = await db
    .select({ unreadCount: count() })
    .from(notificationsTable)
    .where(
      and(
        eq(notificationsTable.recipientId, userId),
        eq(notificationsTable.isRead, false),
      ),
    );

  return { unreadCount: Number(result?.unreadCount ?? 0) };
}

export async function markNotificationAsReadService(
  notificationId: string,
  userId: string,
) {
  const [existing] = await db
    .select({
      id: notificationsTable.id,
      recipientId: notificationsTable.recipientId,
    })
    .from(notificationsTable)
    .where(eq(notificationsTable.id, notificationId))
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Notification not found");
  }

  if (existing.recipientId !== userId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not authorized to access this notification",
    );
  }

  const [updated] = await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.id, notificationId))
    .returning({
      id: notificationsTable.id,
      isRead: notificationsTable.isRead,
    });

  void realtimeHub.emitToUser(userId, "notification:read", {
    notificationId,
  });

  return updated;
}

export async function markAllNotificationsAsReadService(userId: string) {
  const updated = await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(notificationsTable.recipientId, userId),
        eq(notificationsTable.isRead, false),
      ),
    )
    .returning({ id: notificationsTable.id });

  void realtimeHub.emitToUser(userId, "notification:read_all", {
    updatedCount: updated.length,
  });

  return { updatedCount: updated.length };
}

export async function deleteNotificationService(
  notificationId: string,
  userId: string,
) {
  const [existing] = await db
    .select({
      id: notificationsTable.id,
      recipientId: notificationsTable.recipientId,
    })
    .from(notificationsTable)
    .where(eq(notificationsTable.id, notificationId))
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Notification not found");
  }

  if (existing.recipientId !== userId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not authorized to delete this notification",
    );
  }

  await db
    .delete(notificationsTable)
    .where(eq(notificationsTable.id, notificationId));

  void realtimeHub.emitToUser(userId, "notification:deleted", {
    notificationId,
  });

  return { id: notificationId };
}

export async function clearAllNotificationsService(userId: string) {
  const deleted = await db
    .delete(notificationsTable)
    .where(eq(notificationsTable.recipientId, userId))
    .returning({ id: notificationsTable.id });

  void realtimeHub.emitToUser(userId, "notification:cleared", {
    deletedCount: deleted.length,
  });

  return { deletedCount: deleted.length };
}
