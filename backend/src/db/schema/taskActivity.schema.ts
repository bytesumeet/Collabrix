import { index, jsonb, pgEnum, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { TASK_ACTIVITY_EVENT_VALUES } from "../../constants";
import { projectsTable } from "./project.schema";
import { tasksTable } from "./task.schema";
import { usersTable } from "./user.schema";

export const taskActivityEventEnum = pgEnum(
  "task_activity_event",
  TASK_ACTIVITY_EVENT_VALUES,
);

export const taskActivitiesTable = pgTable(
  "task_activities",
  {
    id: uuid().primaryKey().defaultRandom(),
    taskId: uuid()
      .notNull()
      .references(() => tasksTable.id, { onDelete: "cascade" }),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    actorId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    eventType: taskActivityEventEnum().notNull(),
    metadata: jsonb().$type<Record<string, unknown> | null>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("task_activities_task_id_idx").on(table.taskId),
    index("task_activities_project_id_idx").on(table.projectId),
    index("task_activities_created_at_idx").on(table.createdAt),
    index("task_activities_project_created_idx").on(
      table.projectId,
      table.createdAt,
    ),
    index("task_activities_task_created_idx").on(table.taskId, table.createdAt),
  ],
);

export type ITaskActivity = typeof taskActivitiesTable.$inferSelect;
export type INewTaskActivity = typeof taskActivitiesTable.$inferInsert;
