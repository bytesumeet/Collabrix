import { desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { usersTable } from "../../db/schema/user.schema";
import { PROJECT_ROLE, STATUS_CODES } from "../../constants";
import { ApiError } from "../../utils/apiError.util";
import type { CreateProjectInput, UpdateProjectInput } from "./project.validation";

type DbExecutor = Pick<typeof db, "update">;

export async function touchProjectActivity(
  executor: DbExecutor,
  projectId: string,
) {
  await executor
    .update(projectsTable)
    .set({ lastActivityAt: new Date() })
    .where(eq(projectsTable.id, projectId));
}

export async function createProjectService(
  userId: string,
  { title, description, status, dueDate }: CreateProjectInput,
) {
  const now = new Date();
  return db.transaction(async (tx) => {
    const [project] = await tx
      .insert(projectsTable)
      .values({
        title,
        description,
        ownedBy: userId,
        status,
        dueDate,
        lastActivityAt: now,
      })
      .returning({
        id: projectsTable.id,
        title: projectsTable.title,
        description: projectsTable.description,
        ownedBy: projectsTable.ownedBy,
        status: projectsTable.status,
        dueDate: projectsTable.dueDate,
        lastActivityAt: projectsTable.lastActivityAt,
        createdAt: projectsTable.createdAt,
        updatedAt: projectsTable.updatedAt,
      });
    if (!project) {
      throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Failed to create project");
    }
    await tx.insert(projectMembersTable).values({
      projectId: project.id,
      userId,
      role: PROJECT_ROLE.OWNER,
    });

    return project;
  });
}

export async function updateProjectService(
  projectId: string,
  userId: string,
  payload: UpdateProjectInput,
) {
  const [existingProject] = await db
    .select({
      id: projectsTable.id,
      ownedBy: projectsTable.ownedBy,
    })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!existingProject) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (existingProject.ownedBy !== userId) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "Only the project owner can update project details");
  }

  const [updatedProject] = await db
    .update(projectsTable)
    .set({
      ...payload,
      lastActivityAt: new Date(),
    })
    .where(eq(projectsTable.id, projectId))
    .returning({
      id: projectsTable.id,
      title: projectsTable.title,
      description: projectsTable.description,
      ownedBy: projectsTable.ownedBy,
      status: projectsTable.status,
      dueDate: projectsTable.dueDate,
      lastActivityAt: projectsTable.lastActivityAt,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
    });

  return updatedProject;
}

export async function getProjectByIdService(projectId: string, userId: string) {
  const [project] = await db
    .select({
      id: projectsTable.id,
      title: projectsTable.title,
      description: projectsTable.description,
      ownedBy: projectsTable.ownedBy,
      status: projectsTable.status,
      dueDate: projectsTable.dueDate,
      lastActivityAt: projectsTable.lastActivityAt,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
    })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  const members = await db
    .select({
      userId: projectMembersTable.userId,
      username: usersTable.username,
      role: projectMembersTable.role,
    })
    .from(projectMembersTable)
    .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
    .where(eq(projectMembersTable.projectId, projectId));

  const isMember = members.some((member) => member.userId === userId);
  if (!isMember) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not a member of this project",
    );
  }

  return {
    ...project,
    members,
  };
}

export async function getUserProjectsService(userId: string) {
  return db
    .select({
      id: projectsTable.id,
      title: projectsTable.title,
      description: projectsTable.description,
      ownedBy: projectsTable.ownedBy,
      status: projectsTable.status,
      dueDate: projectsTable.dueDate,
      lastActivityAt: projectsTable.lastActivityAt,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
      role: projectMembersTable.role,
    })
    .from(projectMembersTable)
    .innerJoin(projectsTable, eq(projectMembersTable.projectId, projectsTable.id))
    .where(eq(projectMembersTable.userId, userId))
    .orderBy(desc(projectsTable.createdAt));
}

export async function deleteProjectService(projectId: string, userId: string) {
  const [existingProject] = await db
    .select({
      id: projectsTable.id,
      ownedBy: projectsTable.ownedBy,
    })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!existingProject) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (existingProject.ownedBy !== userId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the project owner can delete this project",
    );
  }

  const [deletedProject] = await db
    .delete(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .returning({
      id: projectsTable.id,
      title: projectsTable.title,
      ownedBy: projectsTable.ownedBy,
    });

  return deletedProject;
}
