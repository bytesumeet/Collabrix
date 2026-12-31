import { and, asc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { usersTable } from "../../db/schema/user.schema";

export interface CalendarQueryOptions {
  from?: Date;
  to?: Date;
}

export async function getCalendarDataService(
  userId: string,
  options: CalendarQueryOptions = {},
) {
  const taskConditions = [
    eq(projectMembersTable.userId, userId),
    isNotNull(tasksTable.dueDate),
  ];

  if (options.from) {
    taskConditions.push(gte(tasksTable.dueDate, options.from));
  }
  if (options.to) {
    taskConditions.push(lte(tasksTable.dueDate, options.to));
  }

  const [projects, tasks] = await Promise.all([
    db
      .select({
        id: projectsTable.id,
        title: projectsTable.title,
        status: projectsTable.status,
        dueDate: projectsTable.dueDate,
      })
      .from(projectsTable)
      .innerJoin(
        projectMembersTable,
        eq(projectMembersTable.projectId, projectsTable.id),
      )
      .where(eq(projectMembersTable.userId, userId))
      .orderBy(asc(projectsTable.title)),
    db
      .select({
        id: tasksTable.id,
        projectId: tasksTable.projectId,
        projectTitle: projectsTable.title,
        title: tasksTable.title,
        status: tasksTable.status,
        priority: tasksTable.priority,
        assignedTo: tasksTable.assignedTo,
        assigneeUsername: usersTable.username,
        dueDate: tasksTable.dueDate,
      })
      .from(tasksTable)
      .innerJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
      .innerJoin(
        projectMembersTable,
        eq(projectMembersTable.projectId, tasksTable.projectId),
      )
      .leftJoin(usersTable, eq(tasksTable.assignedTo, usersTable.id))
      .where(and(...taskConditions))
      .orderBy(asc(tasksTable.dueDate), asc(tasksTable.createdAt)),
  ]);

  return {
    projects,
    tasks,
  };
}
