import { and, asc, eq, gte, isNotNull, ne, sql } from "drizzle-orm";
import {
  STATUS_CODES,
  TASK_PRIORITY,
  TASK_STATUS,
  TASK_SUBMISSION_STATUS,
  type ProjectRole,
  type TaskPriority,
  type TaskStatus,
} from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskSubmissionsTable } from "../../db/schema/taskSubmission.schema";
import { usersTable } from "../../db/schema/user.schema";
import { ApiError } from "../../utils/apiError.util";

export type InsightsRange = "7d" | "30d" | "all";

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days,
    ),
  );
}

function getRangeCutoff(range: InsightsRange, now: Date): Date | null {
  if (range === "7d") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === "30d") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  return null;
}

export async function getProjectInsightsService(
  projectId: string,
  userId: string,
  range: InsightsRange = "all",
  now = new Date(),
) {
  const [[project], [membership]] = await Promise.all([
    db
      .select({ id: projectsTable.id })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId))
      .limit(1),
    db
      .select({ role: projectMembersTable.role })
      .from(projectMembersTable)
      .where(
        and(
          eq(projectMembersTable.projectId, projectId),
          eq(projectMembersTable.userId, userId),
        ),
      )
      .limit(1),
  ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!membership) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not a member of this project",
    );
  }

  const todayKey = toUtcDateKey(now);
  const next7Key = toUtcDateKey(addUtcDays(now, 7));
  const cutoff = getRangeCutoff(range, now);
  const rangeCondition = cutoff ? gte(tasksTable.createdAt, cutoff) : sql`true`;

  const submissionConditions = [eq(taskSubmissionsTable.projectId, projectId)];
  if (cutoff) {
    submissionConditions.push(gte(taskSubmissionsTable.submittedAt, cutoff));
  }

  const [
    [taskSummary],
    upcomingRows,
    [submissionSummary],
    workloadRows,
  ] = await Promise.all([
    db
      .select({
        totalTasks: sql<number>`count(*)::int`,
        completedTasks: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.COMPLETED})::int`,
        inProgressTasks: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.IN_PROGRESS})::int`,
        todoTasks: sql<number>`count(*) filter (where ${tasksTable.status} = ${TASK_STATUS.TODO})::int`,
        overdueTasks: sql<number>`count(*) filter (where ${tasksTable.status} <> ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and (${tasksTable.dueDate} at time zone 'UTC')::date < ${todayKey}::date)::int`,
        dueToday: sql<number>`count(*) filter (where ${tasksTable.status} <> ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and (${tasksTable.dueDate} at time zone 'UTC')::date = ${todayKey}::date)::int`,
        dueNext7Days: sql<number>`count(*) filter (where ${tasksTable.status} <> ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and (${tasksTable.dueDate} at time zone 'UTC')::date >= ${todayKey}::date and (${tasksTable.dueDate} at time zone 'UTC')::date <= ${next7Key}::date)::int`,
        rangeTodo: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.status} = ${TASK_STATUS.TODO})::int`,
        rangeInProgress: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.status} = ${TASK_STATUS.IN_PROGRESS})::int`,
        rangeCompleted: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.status} = ${TASK_STATUS.COMPLETED})::int`,
        rangeLow: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.priority} = ${TASK_PRIORITY.LOW})::int`,
        rangeMedium: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.priority} = ${TASK_PRIORITY.MEDIUM})::int`,
        rangeHigh: sql<number>`count(*) filter (where ${rangeCondition} and ${tasksTable.priority} = ${TASK_PRIORITY.HIGH})::int`,
      })
      .from(tasksTable)
      .where(eq(tasksTable.projectId, projectId)),

    db
      .select({
        id: tasksTable.id,
        title: tasksTable.title,
        dueDate: tasksTable.dueDate,
        priority: tasksTable.priority,
        status: tasksTable.status,
        assigneeUsername: usersTable.username,
      })
      .from(tasksTable)
      .leftJoin(usersTable, eq(tasksTable.assignedTo, usersTable.id))
      .where(
        and(
          eq(tasksTable.projectId, projectId),
          ne(tasksTable.status, TASK_STATUS.COMPLETED),
          isNotNull(tasksTable.dueDate),
          sql`(${tasksTable.dueDate} at time zone 'UTC')::date >= ${todayKey}::date`,
        ),
      )
      .orderBy(asc(tasksTable.dueDate), asc(tasksTable.createdAt))
      .limit(6),

    db
      .select({
        total: sql<number>`count(*)::int`,
        pendingReview: sql<number>`count(*) filter (where ${taskSubmissionsTable.reviewStatus} = ${TASK_SUBMISSION_STATUS.PENDING_REVIEW})::int`,
        approved: sql<number>`count(*) filter (where ${taskSubmissionsTable.reviewStatus} = ${TASK_SUBMISSION_STATUS.APPROVED})::int`,
        changesRequested: sql<number>`count(*) filter (where ${taskSubmissionsTable.reviewStatus} = ${TASK_SUBMISSION_STATUS.CHANGES_REQUESTED})::int`,
      })
      .from(taskSubmissionsTable)
      .where(and(...submissionConditions)),

    db
      .select({
        userId: usersTable.id,
        username: usersTable.username,
        role: projectMembersTable.role,
        totalAssigned: sql<number>`count(${tasksTable.id})::int`,
        completed: sql<number>`count(${tasksTable.id}) filter (where ${tasksTable.status} = ${TASK_STATUS.COMPLETED})::int`,
        inProgress: sql<number>`count(${tasksTable.id}) filter (where ${tasksTable.status} = ${TASK_STATUS.IN_PROGRESS})::int`,
        todo: sql<number>`count(${tasksTable.id}) filter (where ${tasksTable.status} = ${TASK_STATUS.TODO})::int`,
        overdue: sql<number>`count(${tasksTable.id}) filter (where ${tasksTable.status} <> ${TASK_STATUS.COMPLETED} and ${tasksTable.dueDate} is not null and (${tasksTable.dueDate} at time zone 'UTC')::date < ${todayKey}::date)::int`,
      })
      .from(projectMembersTable)
      .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
      .leftJoin(
        tasksTable,
        and(
          eq(tasksTable.projectId, projectMembersTable.projectId),
          eq(tasksTable.assignedTo, projectMembersTable.userId),
        ),
      )
      .where(eq(projectMembersTable.projectId, projectId))
      .groupBy(usersTable.id, usersTable.username, projectMembersTable.role)
      .orderBy(asc(usersTable.username)),
  ]);

  const totalTasks = taskSummary?.totalTasks ?? 0;
  const completedTasks = taskSummary?.completedTasks ?? 0;
  const inProgressTasks = taskSummary?.inProgressTasks ?? 0;
  const todoTasks = taskSummary?.todoTasks ?? 0;
  const overdueTasks = taskSummary?.overdueTasks ?? 0;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const rangeTodo = taskSummary?.rangeTodo ?? 0;
  const rangeInProgress = taskSummary?.rangeInProgress ?? 0;
  const rangeCompleted = taskSummary?.rangeCompleted ?? 0;

  return {
    range,
    overview: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      overdueTasks,
      completionPercentage,
    },
    taskDistribution: {
      totalInRange: rangeTodo + rangeInProgress + rangeCompleted,
      byStatus: {
        [TASK_STATUS.TODO]: rangeTodo,
        [TASK_STATUS.IN_PROGRESS]: rangeInProgress,
        [TASK_STATUS.COMPLETED]: rangeCompleted,
      } as Record<TaskStatus, number>,
      byPriority: {
        [TASK_PRIORITY.LOW]: taskSummary?.rangeLow ?? 0,
        [TASK_PRIORITY.MEDIUM]: taskSummary?.rangeMedium ?? 0,
        [TASK_PRIORITY.HIGH]: taskSummary?.rangeHigh ?? 0,
      } as Record<TaskPriority, number>,
      completedVsIncomplete: {
        completed: rangeCompleted,
        incomplete: rangeTodo + rangeInProgress,
      },
    },
    deadlines: {
      overdue: overdueTasks,
      dueToday: taskSummary?.dueToday ?? 0,
      dueNext7Days: taskSummary?.dueNext7Days ?? 0,
      upcomingTasks: upcomingRows.map((row) => ({
        id: row.id,
        title: row.title,
        dueDate: row.dueDate!.toISOString(),
        priority: row.priority,
        status: row.status,
        assigneeUsername: row.assigneeUsername,
      })),
    },
    submissions: {
      total: submissionSummary?.total ?? 0,
      pendingReview: submissionSummary?.pendingReview ?? 0,
      approved: submissionSummary?.approved ?? 0,
      changesRequested: submissionSummary?.changesRequested ?? 0,
    },
    teamWorkload: workloadRows as Array<{
      userId: string;
      username: string;
      role: ProjectRole;
      totalAssigned: number;
      completed: number;
      inProgress: number;
      todo: number;
      overdue: number;
    }>,
  };
}
