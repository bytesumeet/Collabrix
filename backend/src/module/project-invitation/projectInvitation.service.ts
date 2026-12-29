import { and, desc, eq, gt, or } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectInvitationsTable } from "../../db/schema/projectInvitation.schema";
import { usersTable } from "../../db/schema/user.schema";
import {
  INVITATION_STATUS,
  PROJECT_INVITATION_TTL_MS,
  PROJECT_ROLE,
  STATUS_CODES,
} from "../../constants";
import { APP_URL } from "../../config/env";
import { ApiError } from "../../utils/apiError.util";
import sendEmail from "../../service/email.service";

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}

export async function createProjectInvitationService(
  projectId: string,
  requesterId: string,
  targetEmail: string,
) {
  const [project] = await db
    .select({
      id: projectsTable.id,
      title: projectsTable.title,
    })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  const [requesterMembership] = await db
    .select({ role: projectMembersTable.role })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, projectId),
        eq(projectMembersTable.userId, requesterId),
      ),
    )
    .limit(1);

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  if (
    requesterMembership.role !== PROJECT_ROLE.OWNER &&
    requesterMembership.role !== PROJECT_ROLE.ADMIN
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only project owners and admins can send invitations",
    );
  }

  const normalizedEmail = targetEmail.trim().toLowerCase();

  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(usersTable)
    .where(or(eq(usersTable.email, normalizedEmail), eq(usersTable.id, requesterId)));

  const targetUser = users.find((u) => u.email === normalizedEmail);
  const requester = users.find((u) => u.id === requesterId);

  if (!targetUser) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User not found");
  }

  const targetUserId = targetUser.id;

  const [existingMembership] = await db
    .select({ id: projectMembersTable.id })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, projectId),
        eq(projectMembersTable.userId, targetUserId),
      ),
    )
    .limit(1);

  if (existingMembership) {
    throw new ApiError(STATUS_CODES.CONFLICT, "User is already a member of this project");
  }

  const [existingInvitation] = await db
    .select({ id: projectInvitationsTable.id })
    .from(projectInvitationsTable)
    .where(
      and(
        eq(projectInvitationsTable.projectId, projectId),
        eq(projectInvitationsTable.invitedUserId, targetUserId),
        eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
      ),
    )
    .limit(1);

  if (existingInvitation) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "A pending invitation already exists for this user",
    );
  }

  const expiresAt = new Date(Date.now() + PROJECT_INVITATION_TTL_MS);

  let invitation: {
    id: string;
    projectId: string;
    invitedBy: string;
    invitedUserId: string;
    status: string;
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  try {
    const [created] = await db
      .insert(projectInvitationsTable)
      .values({
        projectId,
        invitedBy: requesterId,
        invitedUserId: targetUserId,
        status: INVITATION_STATUS.PENDING,
        expiresAt,
      })
      .returning({
        id: projectInvitationsTable.id,
        projectId: projectInvitationsTable.projectId,
        invitedBy: projectInvitationsTable.invitedBy,
        invitedUserId: projectInvitationsTable.invitedUserId,
        status: projectInvitationsTable.status,
        expiresAt: projectInvitationsTable.expiresAt,
        createdAt: projectInvitationsTable.createdAt,
        updatedAt: projectInvitationsTable.updatedAt,
      });

    invitation = created;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "A pending invitation already exists for this user",
      );
    }
    throw error;
  }

  try {
    await sendEmail({
      to: targetUser.email,
      type: "INVITATION",
      variables: {
        USERNAME: targetUser.username,
        INVITED_BY: requester?.username ?? "A teammate",
        PROJECT_TITLE: project.title,
        INVITATION_URL: `${APP_URL}/invitations/${invitation.id}`,
        ACCEPT_URL: `${APP_URL}/api/v1/project-invitations/${invitation.id}/accept`,
        REJECT_URL: `${APP_URL}/api/v1/project-invitations/${invitation.id}/reject`,
        EXPIRES_IN: "7 days",
      },
    });
  } catch (error) {
    console.error("Failed to send project invitation email:", error);
  }

  return invitation;
}

export async function acceptProjectInvitationService(
  invitationId: string,
  userId: string,
) {
  const [invitation] = await db
    .select({
      id: projectInvitationsTable.id,
      projectId: projectInvitationsTable.projectId,
      invitedUserId: projectInvitationsTable.invitedUserId,
      status: projectInvitationsTable.status,
      expiresAt: projectInvitationsTable.expiresAt,
    })
    .from(projectInvitationsTable)
    .where(eq(projectInvitationsTable.id, invitationId))
    .limit(1);

  if (!invitation) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Invitation not found");
  }

  if (invitation.invitedUserId !== userId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not authorized to accept this invitation",
    );
  }

  if (invitation.status !== INVITATION_STATUS.PENDING) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      `Invitation has already been ${invitation.status}`,
    );
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    await db
      .update(projectInvitationsTable)
      .set({ status: INVITATION_STATUS.EXPIRED })
      .where(
        and(
          eq(projectInvitationsTable.id, invitation.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        ),
      );

    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invitation has expired");
  }

  return db.transaction(async (tx) => {
    const [updatedInvitation] = await tx
      .update(projectInvitationsTable)
      .set({ status: INVITATION_STATUS.ACCEPTED })
      .where(
        and(
          eq(projectInvitationsTable.id, invitation.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
          gt(projectInvitationsTable.expiresAt, new Date()),
        ),
      )
      .returning({
        id: projectInvitationsTable.id,
        projectId: projectInvitationsTable.projectId,
        invitedBy: projectInvitationsTable.invitedBy,
        invitedUserId: projectInvitationsTable.invitedUserId,
        status: projectInvitationsTable.status,
        expiresAt: projectInvitationsTable.expiresAt,
        createdAt: projectInvitationsTable.createdAt,
        updatedAt: projectInvitationsTable.updatedAt,
      });

    if (!updatedInvitation) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Invitation is no longer pending or has expired",
      );
    }

    try {
      const [member] = await tx
        .insert(projectMembersTable)
        .values({
          projectId: invitation.projectId,
          userId,
          role: PROJECT_ROLE.MEMBER,
        })
        .returning({
          id: projectMembersTable.id,
          projectId: projectMembersTable.projectId,
          userId: projectMembersTable.userId,
          role: projectMembersTable.role,
          createdAt: projectMembersTable.createdAt,
          updatedAt: projectMembersTable.updatedAt,
        });

      return {
        invitation: updatedInvitation,
        member,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApiError(STATUS_CODES.CONFLICT, "User is already a member of this project");
      }
      throw error;
    }
  });
}

export async function rejectProjectInvitationService(
  invitationId: string,
  userId: string,
) {
  const [invitation] = await db
    .select({
      id: projectInvitationsTable.id,
      invitedUserId: projectInvitationsTable.invitedUserId,
      status: projectInvitationsTable.status,
      expiresAt: projectInvitationsTable.expiresAt,
    })
    .from(projectInvitationsTable)
    .where(eq(projectInvitationsTable.id, invitationId))
    .limit(1);

  if (!invitation) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Invitation not found");
  }

  if (invitation.invitedUserId !== userId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not authorized to reject this invitation",
    );
  }

  if (invitation.status !== INVITATION_STATUS.PENDING) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      `Invitation has already been ${invitation.status}`,
    );
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    await db
      .update(projectInvitationsTable)
      .set({ status: INVITATION_STATUS.EXPIRED })
      .where(
        and(
          eq(projectInvitationsTable.id, invitation.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        ),
      );

    throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invitation has expired");
  }

  const [updatedInvitation] = await db
    .update(projectInvitationsTable)
    .set({ status: INVITATION_STATUS.REJECTED })
    .where(
      and(
        eq(projectInvitationsTable.id, invitation.id),
        eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        gt(projectInvitationsTable.expiresAt, new Date()),
      ),
    )
    .returning({
      id: projectInvitationsTable.id,
      projectId: projectInvitationsTable.projectId,
      invitedBy: projectInvitationsTable.invitedBy,
      invitedUserId: projectInvitationsTable.invitedUserId,
      status: projectInvitationsTable.status,
      expiresAt: projectInvitationsTable.expiresAt,
      createdAt: projectInvitationsTable.createdAt,
      updatedAt: projectInvitationsTable.updatedAt,
    });

  if (!updatedInvitation) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "Invitation is no longer pending or has expired",
    );
  }

  return updatedInvitation;
}

export async function getMyPendingInvitationsService(userId: string) {
  return db
    .select({
      id: projectInvitationsTable.id,
      status: projectInvitationsTable.status,
      createdAt: projectInvitationsTable.createdAt,
      expiresAt: projectInvitationsTable.expiresAt,
      project: {
        id: projectsTable.id,
        title: projectsTable.title,
      },
      invitedBy: {
        id: usersTable.id,
        username: usersTable.username,
      },
    })
    .from(projectInvitationsTable)
    .innerJoin(projectsTable, eq(projectInvitationsTable.projectId, projectsTable.id))
    .innerJoin(usersTable, eq(projectInvitationsTable.invitedBy, usersTable.id))
    .where(
      and(
        eq(projectInvitationsTable.invitedUserId, userId),
        eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        gt(projectInvitationsTable.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(projectInvitationsTable.createdAt));
}
