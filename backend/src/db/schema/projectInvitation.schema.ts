import { sql } from "drizzle-orm";
import { index, pgEnum, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {
  INVITATION_STATUS,
  INVITATION_STATUS_VALUES,
  PROJECT_ROLE,
} from "../../constants";
import { projectsTable } from "./project.schema";
import { projectRoleEnum } from "./projectMember.schema";
import { usersTable } from "./user.schema";

export const projectInvitationStatusEnum = pgEnum(
  "project_invitation_status",
  INVITATION_STATUS_VALUES,
);

export const projectInvitationsTable = pgTable(
  "project_invitations",
  {
    id: uuid().primaryKey().defaultRandom(),
    projectId: uuid()
      .notNull()
      .references(() => projectsTable.id, { onDelete: "cascade" }),
    invitedBy: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    invitedUserId: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    role: projectRoleEnum().notNull().default(PROJECT_ROLE.MEMBER),
    status: projectInvitationStatusEnum().notNull().default(INVITATION_STATUS.PENDING),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("project_invitations_project_id_idx").on(table.projectId),
    index("project_invitations_invited_user_id_idx").on(table.invitedUserId),
    uniqueIndex("project_invitations_pending_uidx")
      .on(table.projectId, table.invitedUserId)
      .where(sql`${table.status} = 'pending'`),
  ],
);

export type IProjectInvitation = typeof projectInvitationsTable.$inferSelect;
export type INewProjectInvitation = typeof projectInvitationsTable.$inferInsert;
