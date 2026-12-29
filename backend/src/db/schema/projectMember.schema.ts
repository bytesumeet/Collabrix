import { index, pgEnum, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { PROJECT_ROLE, PROJECT_ROLE_VALUES } from "../../constants";
import { projectsTable } from "./project.schema";
import { usersTable } from "./user.schema";

export const projectRoleEnum = pgEnum("project_role", PROJECT_ROLE_VALUES);

export const projectMembersTable = pgTable(
  "project_members",
  {
    id: uuid().primaryKey().defaultRandom(),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    role: projectRoleEnum().notNull().default(PROJECT_ROLE.MEMBER),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("project_members_project_id_idx").on(table.projectId),
    index("project_members_user_id_idx").on(table.userId),
    uniqueIndex("project_members_project_user_uidx").on(table.projectId, table.userId),
  ],
);

export type IProjectMember = typeof projectMembersTable.$inferSelect;
export type INewProjectMember = typeof projectMembersTable.$inferInsert;
