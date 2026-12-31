import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { usersTable } from "../../db/schema/user.schema";
import { PROJECT_ROLE, STATUS_CODES } from "../../constants";
import { ApiError } from "../../utils/apiError.util";
import { queryProjectActivityFeed } from "./activityFeed.helper";
import { realtimeHub } from "../realtime/realtime.hub";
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

function assertProjectDueDateNotInPast(dueDate: string | null | undefined) {
  if (!dueDate) return;
  const dueDay = dueDate.slice(0, 10);
  const todayDay = new Date().toISOString().slice(0, 10);
  if (dueDay < todayDay) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Project due date cannot be in the past",
    );
  }
}

export async function createProjectService(
  userId: string,
  { title, description, status, dueDate }: CreateProjectInput,
) {
  assertProjectDueDateNotInPast(dueDate);
  const now = new Date();
  const project = await db.transaction(async (tx) => {
    const [created] = await tx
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
    if (!created) {
      throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Failed to create project");
    }
    await tx.insert(projectMembersTable).values({
      projectId: created.id,
      userId,
      role: PROJECT_ROLE.OWNER,
    });

    return created;
  });

  void realtimeHub.emitToUser(userId, "project:created", {
    projectId: project.id,
  });

  return project;
}

export async function updateProjectService(
  projectId: string,
  userId: string,
  payload: UpdateProjectInput,
) {
  const [[existingProject], [membership]] = await Promise.all([
    db
      .select({ id: projectsTable.id, dueDate: projectsTable.dueDate })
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

  if (!existingProject) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!membership) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not a member of this project",
    );
  }

  if (
    membership.role !== PROJECT_ROLE.OWNER &&
    membership.role !== PROJECT_ROLE.ADMIN
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only project owners and admins can update project details",
    );
  }

  const updateData: Partial<UpdateProjectInput> = {};
  if (payload.title !== undefined) updateData.title = payload.title;
  if (payload.description !== undefined) {
    updateData.description = payload.description;
  }
  if (payload.status !== undefined) updateData.status = payload.status;
  if (payload.dueDate !== undefined) {
    if (payload.dueDate !== null && payload.dueDate !== existingProject.dueDate) {
      assertProjectDueDateNotInPast(payload.dueDate);
    }
    updateData.dueDate = payload.dueDate;
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "At least one field must be provided",
    );
  }

  const updated = await db.transaction(async (tx) => {
    const [updatedProject] = await tx
      .update(projectsTable)
      .set({
        ...updateData,
        updatedAt: new Date(),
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

    await touchProjectActivity(tx, projectId);
    return updatedProject;
  });

  void realtimeHub.emitToProject(projectId, "project:updated", {
    projectId,
  });

  return updated;
}

export async function getProjectByIdService(projectId: string, userId: string) {
  const [[project], members] = await Promise.all([
    db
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
      .limit(1),
    db
      .select({
        userId: projectMembersTable.userId,
        username: usersTable.username,
        role: projectMembersTable.role,
      })
      .from(projectMembersTable)
      .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
      .where(eq(projectMembersTable.projectId, projectId)),
  ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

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

  const memberRows = await db
    .select({ userId: projectMembersTable.userId })
    .from(projectMembersTable)
    .where(eq(projectMembersTable.projectId, projectId));

  const [deletedProject] = await db
    .delete(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .returning({
      id: projectsTable.id,
      title: projectsTable.title,
      ownedBy: projectsTable.ownedBy,
    });

  if (deletedProject) {
    for (const member of memberRows) {
      void realtimeHub.emitToUser(member.userId, "project:deleted", {
        projectId: deletedProject.id,
      });
    }
  }

  return deletedProject;
}

export async function getProjectActivityService(
  projectId: string,
  userId: string,
) {
  const [[project], [membership]] = await Promise.all([
    db
      .select({ id: projectsTable.id, dueDate: projectsTable.dueDate })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId))
      .limit(1),
    db
      .select({ id: projectMembersTable.id })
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

  return queryProjectActivityFeed(projectId);
}
