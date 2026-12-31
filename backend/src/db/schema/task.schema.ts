import { sql } from "drizzle-orm";
import { index, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import {
  TASK_PRIORITY,
  TASK_PRIORITY_VALUES,
  TASK_STATUS,
  TASK_STATUS_VALUES,
} from "../../constants";
import { projectsTable } from "./project.schema";
import { usersTable } from "./user.schema";

export const taskStatusEnum = pgEnum("task_status", TASK_STATUS_VALUES);

export const taskPriorityEnum = pgEnum("task_priority", TASK_PRIORITY_VALUES);

export const tasksTable = pgTable(
  "tasks",
  {
    id: uuid().primaryKey().defaultRandom(),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    title: varchar({ length: 150 }).notNull(),
    description: text(),
    status: taskStatusEnum().notNull().default(TASK_STATUS.TODO),
    priority: taskPriorityEnum().notNull().default(TASK_PRIORITY.MEDIUM),
    assignedTo: uuid().references(() => usersTable.id, { onDelete: "set null" }),
    createdBy: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    dueDate: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("tasks_project_id_idx").on(table.projectId),
    index("tasks_assigned_to_idx").on(table.assignedTo),
    index("tasks_status_idx").on(table.status),
    index("tasks_project_created_idx").on(table.projectId, table.createdAt),
    index("tasks_assigned_updated_idx").on(table.assignedTo, table.updatedAt),
    index("tasks_active_due_date_idx")
      .on(table.dueDate)
      .where(sql`${table.dueDate} IS NOT NULL AND ${table.status} <> 'completed'`),
  ],
);

export type ITask = typeof tasksTable.$inferSelect;
export type INewTask = typeof tasksTable.$inferInsert;
