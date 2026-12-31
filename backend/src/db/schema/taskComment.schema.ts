import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { projectsTable } from "./project.schema";
import { tasksTable } from "./task.schema";
import { usersTable } from "./user.schema";

export const taskCommentsTable = pgTable(
  "task_comments",
  {
    id: uuid().primaryKey().defaultRandom(),
    taskId: uuid()
      .notNull()
      .references(() => tasksTable.id, { onDelete: "cascade" }),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    authorId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    content: text().notNull(),
    isEdited: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("task_comments_task_id_idx").on(table.taskId),
    index("task_comments_project_id_idx").on(table.projectId),
    index("task_comments_author_id_idx").on(table.authorId),
    index("task_comments_task_created_idx").on(table.taskId, table.createdAt),
  ],
);

export type ITaskComment = typeof taskCommentsTable.$inferSelect;
export type INewTaskComment = typeof taskCommentsTable.$inferInsert;
