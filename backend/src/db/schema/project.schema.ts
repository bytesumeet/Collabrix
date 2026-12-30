import { date, index, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { PROJECT_STATUS, PROJECT_STATUS_VALUES } from "../../constants";
import { usersTable } from "./user.schema";

export const projectStatusEnum = pgEnum("project_status", PROJECT_STATUS_VALUES);

export const projectsTable = pgTable(
  "projects",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: varchar({ length: 150 }).notNull(),
    description: text(),
    ownedBy: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    status: projectStatusEnum().notNull().default(PROJECT_STATUS.PLANNING),
    dueDate: date(),
    lastActivityAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("projects_owned_by_idx").on(table.ownedBy)],
);

export type IProject = typeof projectsTable.$inferSelect;
export type INewProject = typeof projectsTable.$inferInsert;
