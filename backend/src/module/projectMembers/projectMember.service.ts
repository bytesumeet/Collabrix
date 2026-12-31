import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { usersTable } from "../../db/schema/user.schema";
import { NOTIFICATION_TYPE, PROJECT_ROLE, STATUS_CODES } from "../../constants";
import { ApiError } from "../../utils/apiError.util";
import {
  createNotification,
  emitNotificationsCreated,
} from "../notifications/notification.service";
import { touchProjectActivity } from "../projects/project.service";
import { realtimeHub } from "../realtime/realtime.hub";

const ROLE_LABELS: Record<UpdatableProjectRole, string> = {
  [PROJECT_ROLE.ADMIN]: "Project Admin",
  [PROJECT_ROLE.MEMBER]: "Member",
};

export type UpdatableProjectRole =
  | typeof PROJECT_ROLE.ADMIN
  | typeof PROJECT_ROLE.MEMBER;

export async function updateProjectMemberRoleService(
  projectId: string,
  requesterId: string,
  targetUserId: string,
  role: UpdatableProjectRole,
) {
  if (role !== PROJECT_ROLE.ADMIN && role !== PROJECT_ROLE.MEMBER) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Role must be either project_admin or member",
    );
  }

  const [[project], [requesterMembership], [targetMembership]] =
    await Promise.all([
      db
        .select({ id: projectsTable.id, title: projectsTable.title })
        .from(projectsTable)
        .where(eq(projectsTable.id, projectId))
        .limit(1),
      db
        .select({ role: projectMembersTable.role })
        .from(projectMembersTable)
        .where(
          and(
            eq(projectMembersTable.projectId, projectId),
            eq(projectMembersTable.userId, requesterId),
          ),
        )
        .limit(1),
      db
        .select({
          id: projectMembersTable.id,
          role: projectMembersTable.role,
        })
        .from(projectMembersTable)
        .where(
          and(
            eq(projectMembersTable.projectId, projectId),
            eq(projectMembersTable.userId, targetUserId),
          ),
        )
        .limit(1),
    ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  if (requesterMembership.role !== PROJECT_ROLE.OWNER) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the project owner can update member roles",
    );
  }

  if (requesterId === targetUserId) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Project owner cannot change their own role",
    );
  }

  if (!targetMembership) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project member not found");
  }

  if (targetMembership.role === role) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Member already has this role",
    );
  }

  if (targetMembership.role === PROJECT_ROLE.OWNER) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Cannot change the role of the project owner",
    );
  }

  const { updatedMember, createdNotification } = await db.transaction(
    async (tx) => {
      const [updated] = await tx
        .update(projectMembersTable)
        .set({ role })
        .where(
          and(
            eq(projectMembersTable.projectId, projectId),
            eq(projectMembersTable.userId, targetUserId),
            ne(projectMembersTable.role, PROJECT_ROLE.OWNER),
          ),
        )
        .returning({
          id: projectMembersTable.id,
          projectId: projectMembersTable.projectId,
          userId: projectMembersTable.userId,
          role: projectMembersTable.role,
          createdAt: projectMembersTable.createdAt,
          updatedAt: projectMembersTable.updatedAt,
        });

      if (!updated) {
        throw new ApiError(
          STATUS_CODES.CONFLICT,
          "Member role could not be updated",
        );
      }

      await touchProjectActivity(tx, projectId);

      const notification = await createNotification(tx, {
        recipientId: targetUserId,
        actorId: requesterId,
        type: NOTIFICATION_TYPE.PROJECT_MEMBER_ROLE_CHANGED,
        title: "Project role updated",
        message: `Your role in "${project.title}" was updated to ${ROLE_LABELS[role]}.`,
        projectId,
      });

      return { updatedMember: updated, createdNotification: notification };
    },
  );

  void realtimeHub.emitToProject(projectId, "membership:changed", {
    projectId,
    userId: targetUserId,
  });
  void realtimeHub.emitToUser(targetUserId, "membership:changed", {
    projectId,
    userId: targetUserId,
  });
  if (createdNotification) {
    void emitNotificationsCreated([createdNotification]);
  }

  return updatedMember;
}

export async function removeProjectMemberService(
  projectId: string,
  requesterId: string,
  targetUserId: string,
) {
  const [[project], [requesterMembership], [targetMembership]] =
    await Promise.all([
      db
        .select({ id: projectsTable.id, title: projectsTable.title })
        .from(projectsTable)
        .where(eq(projectsTable.id, projectId))
        .limit(1),
      db
        .select({ role: projectMembersTable.role })
        .from(projectMembersTable)
        .where(
          and(
            eq(projectMembersTable.projectId, projectId),
            eq(projectMembersTable.userId, requesterId),
          ),
        )
        .limit(1),
      db
        .select({
          id: projectMembersTable.id,
          role: projectMembersTable.role,
        })
        .from(projectMembersTable)
        .where(
          and(
            eq(projectMembersTable.projectId, projectId),
            eq(projectMembersTable.userId, targetUserId),
          ),
        )
        .limit(1),
    ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  if (
    requesterMembership.role !== PROJECT_ROLE.OWNER &&
    requesterMembership.role !== PROJECT_ROLE.ADMIN
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only project owners and admins can remove members",
    );
  }

  if (requesterId === targetUserId) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "You cannot remove yourself from the project",
    );
  }

  if (!targetMembership) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project member not found");
  }

  if (targetMembership.role === PROJECT_ROLE.OWNER) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "Project owner cannot be removed");
  }

  if (
    requesterMembership.role === PROJECT_ROLE.ADMIN &&
    targetMembership.role !== PROJECT_ROLE.MEMBER
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Project admins can only remove members",
    );
  }

  const deleteConditions = [
    eq(projectMembersTable.projectId, projectId),
    eq(projectMembersTable.userId, targetUserId),
    ne(projectMembersTable.role, PROJECT_ROLE.OWNER),
  ];

  if (requesterMembership.role === PROJECT_ROLE.ADMIN) {
    deleteConditions.push(eq(projectMembersTable.role, PROJECT_ROLE.MEMBER));
  }

  const { deletedMember, createdNotification } = await db.transaction(
    async (tx) => {
      const [deleted] = await tx
        .delete(projectMembersTable)
        .where(and(...deleteConditions))
        .returning({
          id: projectMembersTable.id,
          projectId: projectMembersTable.projectId,
          userId: projectMembersTable.userId,
          role: projectMembersTable.role,
          createdAt: projectMembersTable.createdAt,
          updatedAt: projectMembersTable.updatedAt,
        });

      if (!deleted) {
        throw new ApiError(
          STATUS_CODES.CONFLICT,
          "Member role changed or member was already removed",
        );
      }

      await tx
        .update(tasksTable)
        .set({ assignedTo: null })
        .where(
          and(
            eq(tasksTable.projectId, projectId),
            eq(tasksTable.assignedTo, targetUserId),
          ),
        );

      await touchProjectActivity(tx, projectId);

      const notification = await createNotification(tx, {
        recipientId: targetUserId,
        actorId: requesterId,
        type: NOTIFICATION_TYPE.PROJECT_MEMBER_REMOVED,
        title: "Removed from project",
        message: `You were removed from "${project.title}".`,
        projectId: null,
      });

      return { deletedMember: deleted, createdNotification: notification };
    },
  );

  void realtimeHub.emitToProject(projectId, "membership:changed", {
    projectId,
    userId: targetUserId,
  });
  void realtimeHub.emitToUser(targetUserId, "membership:changed", {
    projectId,
    userId: targetUserId,
  });
  if (createdNotification) {
    void emitNotificationsCreated([createdNotification]);
  }

  return deletedMember;
}

export async function getProjectMembersService(
  projectId: string,
  requesterId: string,
) {
  const [[project], [requesterMembership]] = await Promise.all([
    db
      .select({ id: projectsTable.id, title: projectsTable.title })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId))
      .limit(1),
    db
      .select({ id: projectMembersTable.id })
      .from(projectMembersTable)
      .where(
        and(
          eq(projectMembersTable.projectId, projectId),
          eq(projectMembersTable.userId, requesterId),
        ),
      )
      .limit(1),
  ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  return db
    .select({
      id: projectMembersTable.id,
      projectId: projectMembersTable.projectId,
      role: projectMembersTable.role,
      createdAt: projectMembersTable.createdAt,
      user: {
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
      },
    })
    .from(projectMembersTable)
    .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
    .where(eq(projectMembersTable.projectId, projectId))
    .orderBy(asc(projectMembersTable.createdAt));
}
