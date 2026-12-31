import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { TASK_STATUS } from "../../constants";
import { queryUserRecentActivityFeed } from "../projects/activityFeed.helper";

const RECENT_ITEMS_LIMIT = 5;
const DUE_SOON_DAYS = 7;

export async function getDashboardOverviewStatsService(userId: string) {
  const now = new Date();
  const dueSoonCutoff = new Date(now.getTime() + DUE_SOON_DAYS * 24 * 60 * 60 * 1000);

  const [[projectCountRow], [taskStatsRow]] = await Promise.all([
    db
      .select({
        totalProjects: sql<number>`count(*)::int`,
      })
      .from(projectMembersTable)
      .where(eq(projectMembersTable.userId, userId)),
    db
      .select({
        totalTasks: sql<number>`count(*)::int`,
        todo: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.TODO})::int`,
        inProgress: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.IN_PROGRESS})::int`,
        completed: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.COMPLETED})::int`,
        overdue: sql<number>`count(*) filter (where ${tasksTable.status} != ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and ${tasksTable.dueDate} < ${now})::int`,
        dueSoon: sql<number>`count(*) filter (where ${tasksTable.status} != ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and ${tasksTable.dueDate} >= ${now} and ${tasksTable.dueDate} <= ${dueSoonCutoff})::int`,
      })
      .from(tasksTable)
      .innerJoin(
        projectMembersTable,
        and(
          eq(projectMembersTable.projectId, tasksTable.projectId),
          eq(projectMembersTable.userId, userId),
        ),
      )
      .where(eq(tasksTable.assignedTo, userId)),
  ]);

  return {
    totalProjects: projectCountRow?.totalProjects ?? 0,
    totalTasks: taskStatsRow?.totalTasks ?? 0,
    tasksByStatus: {
      todo: taskStatsRow?.todo ?? 0,
      inProgress: taskStatsRow?.inProgress ?? 0,
      completed: taskStatsRow?.completed ?? 0,
    },
    overdueTasks: taskStatsRow?.overdue ?? 0,
    dueSoonTasks: taskStatsRow?.dueSoon ?? 0,
  };
}

export async function getRecentProjectsService(userId: string) {
  return db
    .select({
      id: projectsTable.id,
      title: projectsTable.title,
      description: projectsTable.description,
      status: projectsTable.status,
      dueDate: projectsTable.dueDate,
      role: projectMembersTable.role,
      lastActivityAt: projectsTable.lastActivityAt,
      createdAt: projectsTable.createdAt,
    })
    .from(projectMembersTable)
    .innerJoin(projectsTable, eq(projectMembersTable.projectId, projectsTable.id))
    .where(eq(projectMembersTable.userId, userId))
    .orderBy(desc(projectsTable.createdAt))
    .limit(RECENT_ITEMS_LIMIT);
}

export async function getMyRecentTasksService(userId: string) {
  return db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      status: tasksTable.status,
      priority: tasksTable.priority,
      dueDate: tasksTable.dueDate,
      createdAt: tasksTable.createdAt,
      updatedAt: tasksTable.updatedAt,
      project: {
        id: projectsTable.id,
        title: projectsTable.title,
      },
    })
    .from(tasksTable)
    .innerJoin(
      projectMembersTable,
      and(
        eq(projectMembersTable.projectId, tasksTable.projectId),
        eq(projectMembersTable.userId, userId),
      ),
    )
    .innerJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .where(eq(tasksTable.assignedTo, userId))
    .orderBy(desc(tasksTable.updatedAt))
    .limit(RECENT_ITEMS_LIMIT);
}

export async function getRecentActivityService(userId: string) {
  return queryUserRecentActivityFeed(userId, RECENT_ITEMS_LIMIT);
}

export async function getDashboardService(userId: string) {
  const [overview, recentProjects, recentTasks, recentActivity] =
    await Promise.all([
      getDashboardOverviewStatsService(userId),
      getRecentProjectsService(userId),
      getMyRecentTasksService(userId),
      getRecentActivityService(userId),
    ]);

  return {
    overview,
    recentProjects,
    recentTasks,
    recentActivity,
  };
}
