import { and, desc, eq } from "drizzle-orm";
import type { TaskActivityEventType } from "../../constants";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskActivitiesTable } from "../../db/schema/taskActivity.schema";
import { usersTable } from "../../db/schema/user.schema";

export interface ActivityFeedItem {
  id: string;
  eventType: TaskActivityEventType;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  actor: {
    id: string;
    username: string;
  } | null;
  project: {
    id: string;
    title: string;
  };
  task: {
    id: string;
    title: string;
  } | null;
}

const activitySelect = {
  id: taskActivitiesTable.id,
  eventType: taskActivitiesTable.eventType,
  metadata: taskActivitiesTable.metadata,
  createdAt: taskActivitiesTable.createdAt,
  actorId: usersTable.id,
  actorUsername: usersTable.username,
  projectId: projectsTable.id,
  projectTitle: projectsTable.title,
  taskId: tasksTable.id,
  taskTitle: tasksTable.title,
};

function mapActivityRow(row: {
  id: string;
  eventType: TaskActivityEventType;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  actorId: string | null;
  actorUsername: string | null;
  projectId: string;
  projectTitle: string;
  taskId: string | null;
  taskTitle: string | null;
}): ActivityFeedItem {
  return {
    id: row.id,
    eventType: row.eventType,
    metadata: row.metadata,
    createdAt: row.createdAt,
    actor:
      row.actorId && row.actorUsername
        ? {
            id: row.actorId,
            username: row.actorUsername,
          }
        : null,
    project: {
      id: row.projectId,
      title: row.projectTitle,
    },
    task:
      row.taskId && row.taskTitle
        ? {
            id: row.taskId,
            title: row.taskTitle,
          }
        : null,
  };
}

export async function queryProjectActivityFeed(
  projectId: string,
  limit = 25,
): Promise<ActivityFeedItem[]> {
  const rows = await db
    .select(activitySelect)
    .from(taskActivitiesTable)
    .innerJoin(projectsTable, eq(taskActivitiesTable.projectId, projectsTable.id))
    .leftJoin(tasksTable, eq(taskActivitiesTable.taskId, tasksTable.id))
    .leftJoin(usersTable, eq(taskActivitiesTable.actorId, usersTable.id))
    .where(eq(taskActivitiesTable.projectId, projectId))
    .orderBy(desc(taskActivitiesTable.createdAt))
    .limit(limit);

  return rows.map(mapActivityRow);
}

export async function queryUserRecentActivityFeed(
  userId: string,
  limit = 10,
): Promise<ActivityFeedItem[]> {
  const rows = await db
    .select(activitySelect)
    .from(taskActivitiesTable)
    .innerJoin(
      projectMembersTable,
      and(
        eq(projectMembersTable.projectId, taskActivitiesTable.projectId),
        eq(projectMembersTable.userId, userId),
      ),
    )
    .innerJoin(projectsTable, eq(taskActivitiesTable.projectId, projectsTable.id))
    .leftJoin(tasksTable, eq(taskActivitiesTable.taskId, tasksTable.id))
    .leftJoin(usersTable, eq(taskActivitiesTable.actorId, usersTable.id))
    .orderBy(desc(taskActivitiesTable.createdAt))
    .limit(limit);

  return rows.map(mapActivityRow);
}
