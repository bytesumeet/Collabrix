import { sql } from "drizzle-orm";
import { index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {
  TASK_SUBMISSION_STATUS,
  TASK_SUBMISSION_STATUS_VALUES,
} from "../../constants";
import { projectsTable } from "./project.schema";
import { tasksTable } from "./task.schema";
import { usersTable } from "./user.schema";

export const taskSubmissionStatusEnum = pgEnum(
  "task_submission_status",
  TASK_SUBMISSION_STATUS_VALUES,
);

export const taskSubmissionsTable = pgTable(
  "task_submissions",
  {
    id: uuid().primaryKey().defaultRandom(),
    taskId: uuid()
      .notNull()
      .references(() => tasksTable.id, { onDelete: "cascade" }),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    submitterId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    description: text().notNull(),
    reviewStatus: taskSubmissionStatusEnum()
      .notNull()
      .default(TASK_SUBMISSION_STATUS.PENDING_REVIEW),
    reviewerId: uuid().references(() => usersTable.id, { onDelete: "set null" }),
    reviewFeedback: text(),
    submittedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("task_submissions_task_id_idx").on(table.taskId),
    index("task_submissions_project_id_idx").on(table.projectId),
    index("task_submissions_submitter_id_idx").on(table.submitterId),
    index("task_submissions_status_idx").on(table.reviewStatus),
    index("task_submissions_task_submitted_created_idx").on(
      table.taskId,
      table.submittedAt,
      table.createdAt,
    ),
    uniqueIndex("task_submissions_active_task_uidx")
      .on(table.taskId)
      .where(sql`${table.reviewStatus} IN ('pending_review', 'approved')`),
  ],
);

export type ITaskSubmission = typeof taskSubmissionsTable.$inferSelect;
export type INewTaskSubmission = typeof taskSubmissionsTable.$inferInsert;
