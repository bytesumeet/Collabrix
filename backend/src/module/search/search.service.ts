import { and, asc, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { usersTable } from "../../db/schema/user.schema";

const MAX_RESULTS_PER_CATEGORY = 8;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function searchWorkspaceService(userId: string, rawQuery: string) {
  const normalized = rawQuery.trim();
  if (!normalized) {
    return {
      projects: [],
      tasks: [],
      members: [],
    };
  }

  const memberships = await db
    .select({ projectId: projectMembersTable.projectId })
    .from(projectMembersTable)
    .where(eq(projectMembersTable.userId, userId));

  const accessibleProjectIds = memberships.map((m) => m.projectId);
  if (accessibleProjectIds.length === 0) {
    return {
      projects: [],
      tasks: [],
      members: [],
    };
  }

  const pattern = `%${escapeLikePattern(normalized)}%`;

  const [projects, tasks, rawMembers] = await Promise.all([
    db
      .select({
        id: projectsTable.id,
        title: projectsTable.title,
        description: projectsTable.description,
        status: projectsTable.status,
      })
      .from(projectsTable)
      .where(
        and(
          inArray(projectsTable.id, accessibleProjectIds),
          or(
            ilike(projectsTable.title, pattern),
            ilike(projectsTable.description, pattern),
          ),
        ),
      )
      .orderBy(desc(projectsTable.lastActivityAt))
      .limit(MAX_RESULTS_PER_CATEGORY),

    db
      .select({
        id: tasksTable.id,
        title: tasksTable.title,
        status: tasksTable.status,
        priority: tasksTable.priority,
        projectId: projectsTable.id,
        projectTitle: projectsTable.title,
      })
      .from(tasksTable)
      .innerJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
      .where(
        and(
          inArray(tasksTable.projectId, accessibleProjectIds),
          or(
            ilike(tasksTable.title, pattern),
            ilike(tasksTable.description, pattern),
          ),
        ),
      )
      .orderBy(desc(tasksTable.updatedAt))
      .limit(MAX_RESULTS_PER_CATEGORY),

    db
      .select({
        userId: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
        role: projectMembersTable.role,
        projectId: projectsTable.id,
        projectTitle: projectsTable.title,
      })
      .from(projectMembersTable)
      .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
      .innerJoin(
        projectsTable,
        eq(projectMembersTable.projectId, projectsTable.id),
      )
      .where(
        and(
          inArray(projectMembersTable.projectId, accessibleProjectIds),
          or(
            ilike(usersTable.username, pattern),
            ilike(usersTable.email, pattern),
          ),
        ),
      )
      .orderBy(asc(usersTable.username))
      .limit(MAX_RESULTS_PER_CATEGORY * 3),
  ]);

  const seenMemberIds = new Set<string>();
  const members: {
    userId: string;
    username: string;
    email: string;
    role: string;
    project: { id: string; title: string };
  }[] = [];

  for (const row of rawMembers) {
    if (seenMemberIds.has(row.userId)) continue;
    seenMemberIds.add(row.userId);
    members.push({
      userId: row.userId,
      username: row.username,
      email: row.email,
      role: row.role,
      project: {
        id: row.projectId,
        title: row.projectTitle,
      },
    });
    if (members.length >= MAX_RESULTS_PER_CATEGORY) break;
  }

  return {
    projects,
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      project: {
        id: task.projectId,
        title: task.projectTitle,
      },
    })),
    members,
  };
}
