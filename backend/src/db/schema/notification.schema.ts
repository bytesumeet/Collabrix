import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { NOTIFICATION_TYPE_VALUES } from "../../constants";
import { projectInvitationsTable } from "./projectInvitation.schema";
import { projectsTable } from "./project.schema";
import { tasksTable } from "./task.schema";
import { taskSubmissionsTable } from "./taskSubmission.schema";
import { usersTable } from "./user.schema";

export const notificationTypeEnum = pgEnum(
  "notification_type",
  NOTIFICATION_TYPE_VALUES,
);

export const notificationsTable = pgTable(
  "notifications",
  {
    id: uuid().primaryKey().defaultRandom(),
    recipientId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    actorId: uuid().references(() => usersTable.id, { onDelete: "set null" }),
    type: notificationTypeEnum().notNull(),
    title: varchar({ length: 160 }).notNull(),
    message: text().notNull(),
    projectId: uuid().references(() => projectsTable.id, { onDelete: "cascade" }),
    taskId: uuid().references(() => tasksTable.id, { onDelete: "cascade" }),
    invitationId: uuid().references(() => projectInvitationsTable.id, {
      onDelete: "cascade",
    }),
    submissionId: uuid().references(() => taskSubmissionsTable.id, {
      onDelete: "cascade",
    }),
    isRead: boolean().notNull().default(false),
    dedupeKey: varchar({ length: 200 }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_recipient_id_idx").on(table.recipientId),
    index("notifications_recipient_read_idx").on(table.recipientId, table.isRead),
    index("notifications_recipient_created_idx").on(
      table.recipientId,
      table.createdAt,
    ),
    index("notifications_created_at_idx").on(table.createdAt),
    uniqueIndex("notifications_dedupe_key_uidx")
      .on(table.dedupeKey)
      .where(sql`${table.dedupeKey} IS NOT NULL`),
  ],
);

export type INotification = typeof notificationsTable.$inferSelect;
export type INewNotification = typeof notificationsTable.$inferInsert;
