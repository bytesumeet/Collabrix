import { and, eq, isNotNull, lte, ne } from "drizzle-orm";
import {
  NOTIFICATION_TYPE,
  TASK_STATUS,
  type NotificationType,
} from "../../constants";
import { db } from "../../db";
import { notificationsTable } from "../../db/schema/notification.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { emitNotificationsCreated } from "./notification.service";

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

function endOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  );
}

function formatDateLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

export async function processTaskDeadlineNotifications(
  now = new Date(),
  projectIdFilter?: string,
) {
  const todayKey = toUtcDateKey(now);
  const tomorrow = addUtcDays(now, 1);
  const tomorrowKey = toUtcDateKey(tomorrow);
  const tomorrowEnd = endOfUtcDay(tomorrow);

  const conditions = [
    ne(tasksTable.status, TASK_STATUS.COMPLETED),
    isNotNull(tasksTable.dueDate),
    isNotNull(tasksTable.assignedTo),
    lte(tasksTable.dueDate, tomorrowEnd),
  ];

  if (projectIdFilter) {
    conditions.push(eq(tasksTable.projectId, projectIdFilter));
  }

  const candidateTasks = await db
    .select({
      taskId: tasksTable.id,
      taskTitle: tasksTable.title,
      dueDate: tasksTable.dueDate,
      assignedTo: tasksTable.assignedTo,
      projectId: projectsTable.id,
      projectTitle: projectsTable.title,
    })
    .from(tasksTable)
    .innerJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .innerJoin(
      projectMembersTable,
      and(
        eq(projectMembersTable.projectId, tasksTable.projectId),
        eq(projectMembersTable.userId, tasksTable.assignedTo),
      ),
    )
    .where(and(...conditions));

  const valuesToInsert: Array<{
    recipientId: string;
    actorId: null;
    type: NotificationType;
    title: string;
    message: string;
    projectId: string;
    taskId: string;
    dedupeKey: string;
  }> = [];

  for (const row of candidateTasks) {
    if (!row.dueDate || !row.assignedTo) continue;

    const dueKey = toUtcDateKey(row.dueDate);
    const formattedDue = formatDateLabel(dueKey);

    let type: NotificationType;
    let title: string;
    let message: string;

    if (dueKey === tomorrowKey) {
      type = NOTIFICATION_TYPE.TASK_DUE_TOMORROW;
      title = "Task Due Tomorrow";
      message = `"${row.taskTitle}" in ${row.projectTitle} is due tomorrow (${formattedDue}).`;
    } else if (dueKey === todayKey) {
      type = NOTIFICATION_TYPE.TASK_DUE_TODAY;
      title = "Task Due Today";
      message = `"${row.taskTitle}" in ${row.projectTitle} is due today (${formattedDue}).`;
    } else if (dueKey < todayKey) {
      type = NOTIFICATION_TYPE.TASK_OVERDUE;
      title = "Task Overdue";
      message = `"${row.taskTitle}" in ${row.projectTitle} is overdue (due ${formattedDue}).`;
    } else {
      continue;
    }

    valuesToInsert.push({
      recipientId: row.assignedTo,
      actorId: null,
      type,
      title,
      message,
      projectId: row.projectId,
      taskId: row.taskId,
      dedupeKey: `${type}:${row.taskId}:${row.assignedTo}:${dueKey}`,
    });
  }

  if (valuesToInsert.length === 0) {
    return [];
  }

  const inserted = await db
    .insert(notificationsTable)
    .values(valuesToInsert)
    .onConflictDoNothing()
    .returning({
      id: notificationsTable.id,
      recipientId: notificationsTable.recipientId,
      type: notificationsTable.type,
    });

  if (inserted.length > 0) {
    await emitNotificationsCreated(inserted);
  }

  return inserted;
}

const DEFAULT_REMINDER_INTERVAL_MS = 60 * 60 * 1000;

export function startTaskDeadlineScheduler(
  intervalMs = DEFAULT_REMINDER_INTERVAL_MS,
) {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await processTaskDeadlineNotifications();
    } catch (error) {
      console.error("Task deadline reminder tick failed:", error);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(() => {
    void tick();
  }, intervalMs);

  return () => {
    clearInterval(timer);
  };
}
