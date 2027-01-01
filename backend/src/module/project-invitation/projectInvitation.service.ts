import { and, desc, eq, gt, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectInvitationsTable } from "../../db/schema/projectInvitation.schema";
import { usersTable } from "../../db/schema/user.schema";
import {
  INVITATION_REINVITE_COOLDOWN_MS,
  INVITATION_STATUS,
  NOTIFICATION_TYPE,
  PROJECT_INVITATION_TTL_MS,
  PROJECT_ROLE,
  STATUS_CODES,
  type ProjectRole,
} from "../../constants";
import { APP_URL } from "../../config/env";
import { ApiError } from "../../utils/apiError.util";
import sendEmail from "../../service/email.service";
import { createNotification, emitNotificationsCreated } from "../notifications/notification.service";
import { touchProjectActivity } from "../projects/project.service";
import { realtimeHub } from "../realtime/realtime.hub";

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}

async function assertProjectInvitationManager(
  projectId: string,
  requesterId: string,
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
      "Only project owners and admins can manage project invitations",
    );
  }

  return project;
}

export async function createProjectInvitationService(
  projectId: string,
  requesterId: string,
  targetEmail: string,
  role: Extract<ProjectRole, "project_admin" | "member"> = PROJECT_ROLE.MEMBER,
) {
  const project = await assertProjectInvitationManager(projectId, requesterId);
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
    .select({
      id: projectInvitationsTable.id,
      expiresAt: projectInvitationsTable.expiresAt,
    })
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
    if (existingInvitation.expiresAt.getTime() <= Date.now()) {
      await db
        .update(projectInvitationsTable)
        .set({ status: INVITATION_STATUS.EXPIRED })
        .where(
          and(
            eq(projectInvitationsTable.id, existingInvitation.id),
            eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
          ),
        );
    } else {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "A pending invitation already exists for this user",
      );
    }
  }

  const expiresAt = new Date(Date.now() + PROJECT_INVITATION_TTL_MS);

  let invitation: {
    id: string;
    projectId: string;
    invitedBy: string;
    invitedUserId: string;
    role: ProjectRole;
    status: string;
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  let invitationNotification: {
    id: string;
    recipientId: string;
    type: string;
  } | null = null;

  try {
    invitation = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(projectInvitationsTable)
        .values({
          projectId,
          invitedBy: requesterId,
          invitedUserId: targetUserId,
          role,
          status: INVITATION_STATUS.PENDING,
          expiresAt,
        })
        .returning({
          id: projectInvitationsTable.id,
          projectId: projectInvitationsTable.projectId,
          invitedBy: projectInvitationsTable.invitedBy,
          invitedUserId: projectInvitationsTable.invitedUserId,
          role: projectInvitationsTable.role,
          status: projectInvitationsTable.status,
          expiresAt: projectInvitationsTable.expiresAt,
          createdAt: projectInvitationsTable.createdAt,
          updatedAt: projectInvitationsTable.updatedAt,
        });

      invitationNotification = await createNotification(tx, {
        recipientId: targetUserId,
        actorId: requesterId,
        type: NOTIFICATION_TYPE.PROJECT_INVITATION_RECEIVED,
        title: "Project Invitation",
        message: `You were invited to join "${project.title}" as ${role.replace("_", " ")}.`,
        projectId,
        invitationId: created.id,
      });

      await touchProjectActivity(tx, projectId);
      return created;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "A pending invitation already exists for this user",
      );
    }
    throw error;
  }

  if (invitationNotification) {
    void emitNotificationsCreated([invitationNotification]);
  }
  void realtimeHub.emitToProject(projectId, "invitation:updated", {
    projectId,
    invitationId: invitation.id,
    status: invitation.status,
  });
  void realtimeHub.emitToUser(targetUser.id, "invitation:updated", {
    projectId,
    invitationId: invitation.id,
    status: invitation.status,
  });

  let emailSent = false;
  try {
    await sendEmail({
      to: targetUser.email,
      type: "INVITATION",
      variables: {
        USERNAME: targetUser.username,
        INVITED_BY: requester?.username ?? "A teammate",
        PROJECT_TITLE: project.title,
        INVITATION_URL: `${APP_URL}/invitations/${invitation.id}`,
        ACCEPT_URL: `${APP_URL}/invitations/${invitation.id}?action=accept`,
        REJECT_URL: `${APP_URL}/invitations/${invitation.id}?action=reject`,
        EXPIRES_IN: "7 days",
      },
    });
    emailSent = true;
  } catch (error) {
    console.error("Failed to send project invitation email:", error);
  }

  return {
    ...invitation,
    emailSent,
  };
}

export async function getProjectInvitationsService(
  projectId: string,
  requesterId: string,
) {
  await assertProjectInvitationManager(projectId, requesterId);

  const invitedUser = alias(usersTable, "invited_user");
  const inviterUser = alias(usersTable, "inviter_user");

  return db
    .select({
      id: projectInvitationsTable.id,
      projectId: projectInvitationsTable.projectId,
      role: projectInvitationsTable.role,
      status: projectInvitationsTable.status,
      expiresAt: projectInvitationsTable.expiresAt,
      createdAt: projectInvitationsTable.createdAt,
      updatedAt: projectInvitationsTable.updatedAt,
      invitedUser: {
        id: invitedUser.id,
        username: invitedUser.username,
        email: invitedUser.email,
      },
      invitedBy: {
        id: inviterUser.id,
        username: inviterUser.username,
      },
    })
    .from(projectInvitationsTable)
    .innerJoin(
      invitedUser,
      eq(projectInvitationsTable.invitedUserId, invitedUser.id),
    )
    .innerJoin(
      inviterUser,
      eq(projectInvitationsTable.invitedBy, inviterUser.id),
    )
    .where(eq(projectInvitationsTable.projectId, projectId))
    .orderBy(desc(projectInvitationsTable.createdAt));
}

export async function resendProjectInvitationService(
  projectId: string,
  invitationId: string,
  requesterId: string,
) {
  const project = await assertProjectInvitationManager(projectId, requesterId);

  const [existing] = await db
    .select({
      id: projectInvitationsTable.id,
      projectId: projectInvitationsTable.projectId,
      invitedUserId: projectInvitationsTable.invitedUserId,
      status: projectInvitationsTable.status,
      createdAt: projectInvitationsTable.createdAt,
      updatedAt: projectInvitationsTable.updatedAt,
    })
    .from(projectInvitationsTable)
    .where(
      and(
        eq(projectInvitationsTable.id, invitationId),
        eq(projectInvitationsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Invitation not found");
  }

  if (existing.status !== INVITATION_STATUS.PENDING) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      `Cannot resend an invitation that is ${existing.status}`,
    );
  }

  const lastSentAt = existing.updatedAt ?? existing.createdAt;
  const elapsedMs = Date.now() - new Date(lastSentAt).getTime();
  if (elapsedMs < INVITATION_REINVITE_COOLDOWN_MS) {
    const remainingMs = INVITATION_REINVITE_COOLDOWN_MS - elapsedMs;
    const remainingHours = Math.floor(remainingMs / (60 * 60 * 1000));
    const remainingMinutes = Math.max(
      1,
      Math.ceil(remainingMs / (60 * 1000)),
    );
    const waitText =
      remainingHours >= 1
        ? `${remainingHours} hour${remainingHours === 1 ? "" : "s"}`
        : `${remainingMinutes} minute${remainingMinutes === 1 ? "" : "s"}`;
    throw new ApiError(
      STATUS_CODES.TOO_MANY_REQUESTS,
      `You can reinvite this user in ${waitText} (1 reinvite email per 24 hours).`,
    );
  }

  const newExpiresAt = new Date(Date.now() + PROJECT_INVITATION_TTL_MS);

  const updatedInvitation = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(projectInvitationsTable)
      .set({
        expiresAt: newExpiresAt,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(projectInvitationsTable.id, existing.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        ),
      )
      .returning({
        id: projectInvitationsTable.id,
        projectId: projectInvitationsTable.projectId,
        invitedBy: projectInvitationsTable.invitedBy,
        invitedUserId: projectInvitationsTable.invitedUserId,
        role: projectInvitationsTable.role,
        status: projectInvitationsTable.status,
        expiresAt: projectInvitationsTable.expiresAt,
        createdAt: projectInvitationsTable.createdAt,
        updatedAt: projectInvitationsTable.updatedAt,
      });

    if (!updated) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Invitation is no longer pending",
      );
    }

    await touchProjectActivity(tx, projectId);
    return updated;
  });

  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    })
    .from(usersTable)
    .where(
      or(
        eq(usersTable.id, existing.invitedUserId),
        eq(usersTable.id, requesterId),
      ),
    );

  const targetUser = users.find((u) => u.id === existing.invitedUserId);
  const requester = users.find((u) => u.id === requesterId);

  let emailSent = false;
  if (targetUser) {
    try {
      await sendEmail({
        to: targetUser.email,
        type: "INVITATION",
        variables: {
          USERNAME: targetUser.username,
          INVITED_BY: requester?.username ?? "A teammate",
          PROJECT_TITLE: project.title,
          INVITATION_URL: `${APP_URL}/invitations/${updatedInvitation.id}`,
          ACCEPT_URL: `${APP_URL}/invitations/${updatedInvitation.id}?action=accept`,
          REJECT_URL: `${APP_URL}/invitations/${updatedInvitation.id}?action=reject`,
          EXPIRES_IN: "7 days",
        },
      });
      emailSent = true;
    } catch (error) {
      console.error("Failed to resend project invitation email:", error);
    }
  }

  void realtimeHub.emitToProject(projectId, "invitation:updated", {
    projectId,
    invitationId: updatedInvitation.id,
    status: updatedInvitation.status,
  });
  void realtimeHub.emitToUser(existing.invitedUserId, "invitation:updated", {
    projectId,
    invitationId: updatedInvitation.id,
    status: updatedInvitation.status,
  });

  return {
    ...updatedInvitation,
    emailSent,
  };
}

export async function revokeProjectInvitationService(
  projectId: string,
  invitationId: string,
  requesterId: string,
) {
  await assertProjectInvitationManager(projectId, requesterId);

  const [existing] = await db
    .select({
      id: projectInvitationsTable.id,
      status: projectInvitationsTable.status,
    })
    .from(projectInvitationsTable)
    .where(
      and(
        eq(projectInvitationsTable.id, invitationId),
        eq(projectInvitationsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Invitation not found");
  }

  if (existing.status !== INVITATION_STATUS.PENDING) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      `Cannot revoke an invitation that is already ${existing.status}`,
    );
  }

  const revoked = await db.transaction(async (tx) => {
    const [revoked] = await tx
      .update(projectInvitationsTable)
      .set({
        status: INVITATION_STATUS.REVOKED,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(projectInvitationsTable.id, existing.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        ),
      )
      .returning({
        id: projectInvitationsTable.id,
        projectId: projectInvitationsTable.projectId,
        invitedBy: projectInvitationsTable.invitedBy,
        invitedUserId: projectInvitationsTable.invitedUserId,
        role: projectInvitationsTable.role,
        status: projectInvitationsTable.status,
        expiresAt: projectInvitationsTable.expiresAt,
        createdAt: projectInvitationsTable.createdAt,
        updatedAt: projectInvitationsTable.updatedAt,
      });

    if (!revoked) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Invitation is no longer pending",
      );
    }

    await touchProjectActivity(tx, projectId);
    return revoked;
  });

  void realtimeHub.emitToProject(projectId, "invitation:updated", {
    projectId,
    invitationId: revoked.id,
    status: revoked.status,
  });
  void realtimeHub.emitToUser(revoked.invitedUserId, "invitation:updated", {
    projectId,
    invitationId: revoked.id,
    status: revoked.status,
  });

  return revoked;
}

export async function getProjectInvitationByIdService(
  invitationId: string,
  requesterId: string,
) {
  const invitedUser = alias(usersTable, "invited_user");
  const inviterUser = alias(usersTable, "inviter_user");

  const [invitation] = await db
    .select({
      id: projectInvitationsTable.id,
      projectId: projectInvitationsTable.projectId,
      invitedUserId: projectInvitationsTable.invitedUserId,
      role: projectInvitationsTable.role,
      status: projectInvitationsTable.status,
      expiresAt: projectInvitationsTable.expiresAt,
      createdAt: projectInvitationsTable.createdAt,
      updatedAt: projectInvitationsTable.updatedAt,
      project: {
        id: projectsTable.id,
        title: projectsTable.title,
      },
      invitedBy: {
        id: inviterUser.id,
        username: inviterUser.username,
      },
      invitedUser: {
        id: invitedUser.id,
        username: invitedUser.username,
        email: invitedUser.email,
      },
    })
    .from(projectInvitationsTable)
    .innerJoin(
      projectsTable,
      eq(projectInvitationsTable.projectId, projectsTable.id),
    )
    .innerJoin(
      inviterUser,
      eq(projectInvitationsTable.invitedBy, inviterUser.id),
    )
    .innerJoin(
      invitedUser,
      eq(projectInvitationsTable.invitedUserId, invitedUser.id),
    )
    .where(eq(projectInvitationsTable.id, invitationId))
    .limit(1);

  if (!invitation) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Invitation not found");
  }

  const isRecipient = invitation.invitedUserId === requesterId;
  if (!isRecipient) {
    const [membership] = await db
      .select({ role: projectMembersTable.role })
      .from(projectMembersTable)
      .where(
        and(
          eq(projectMembersTable.projectId, invitation.projectId),
          eq(projectMembersTable.userId, requesterId),
        ),
      )
      .limit(1);

    const isProjectManager =
      membership &&
      (membership.role === PROJECT_ROLE.OWNER ||
        membership.role === PROJECT_ROLE.ADMIN);

    if (!isProjectManager) {
      throw new ApiError(
        STATUS_CODES.FORBIDDEN,
        "You are not authorized to view this invitation",
      );
    }
  }

  let resolvedStatus = invitation.status;
  if (
    resolvedStatus === INVITATION_STATUS.PENDING &&
    invitation.expiresAt.getTime() <= Date.now()
  ) {
    await db
      .update(projectInvitationsTable)
      .set({ status: INVITATION_STATUS.EXPIRED })
      .where(
        and(
          eq(projectInvitationsTable.id, invitation.id),
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
        ),
      );
    resolvedStatus = INVITATION_STATUS.EXPIRED;
  }

  return {
    id: invitation.id,
    projectId: invitation.projectId,
    role: invitation.role,
    status: resolvedStatus,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    updatedAt: invitation.updatedAt,
    project: invitation.project,
    invitedBy: invitation.invitedBy,
    invitedUser: invitation.invitedUser,
  };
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
      role: projectInvitationsTable.role,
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

  const result = await db.transaction(async (tx) => {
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
        role: projectInvitationsTable.role,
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
          role: invitation.role,
        })
        .returning({
          id: projectMembersTable.id,
          projectId: projectMembersTable.projectId,
          userId: projectMembersTable.userId,
          role: projectMembersTable.role,
          createdAt: projectMembersTable.createdAt,
          updatedAt: projectMembersTable.updatedAt,
        });

      const joinedNotification = await createNotification(tx, {
        recipientId: updatedInvitation.invitedBy,
        actorId: userId,
        type: NOTIFICATION_TYPE.PROJECT_MEMBER_ADDED,
        title: "Member Joined Project",
        message: "A team member accepted your invitation and joined the project.",
        projectId: invitation.projectId,
      });

      await touchProjectActivity(tx, invitation.projectId);

      return {
        invitation: updatedInvitation,
        member,
        joinedNotification,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApiError(STATUS_CODES.CONFLICT, "User is already a member of this project");
      }
      throw error;
    }
  });

  if (result.joinedNotification) {
    void emitNotificationsCreated([result.joinedNotification]);
  }
  void realtimeHub.emitToProject(invitation.projectId, "membership:changed", {
    projectId: invitation.projectId,
    userId,
  });
  void realtimeHub.emitToProject(invitation.projectId, "invitation:updated", {
    projectId: invitation.projectId,
    invitationId: result.invitation.id,
    status: result.invitation.status,
  });
  void realtimeHub.emitToUser(userId, "invitation:updated", {
    projectId: invitation.projectId,
    invitationId: result.invitation.id,
    status: result.invitation.status,
  });

  return {
    invitation: result.invitation,
    member: result.member,
  };
}

export async function rejectProjectInvitationService(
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
      role: projectInvitationsTable.role,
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

  void realtimeHub.emitToProject(invitation.projectId, "invitation:updated", {
    projectId: invitation.projectId,
    invitationId: updatedInvitation.id,
    status: updatedInvitation.status,
  });
  void realtimeHub.emitToUser(userId, "invitation:updated", {
    projectId: invitation.projectId,
    invitationId: updatedInvitation.id,
    status: updatedInvitation.status,
  });

  return updatedInvitation;
}

export type IncomingInvitationFilter =
  | "pending"
  | "accepted"
  | "rejected"
  | "all";

export async function getMyPendingInvitationsService(
  userId: string,
  statusFilter: IncomingInvitationFilter = "pending",
) {
  const now = new Date();
  const baseConditions = [eq(projectInvitationsTable.invitedUserId, userId)];

  if (statusFilter === "pending") {
    baseConditions.push(
      eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
      gt(projectInvitationsTable.expiresAt, now),
    );
  } else if (statusFilter === "accepted") {
    baseConditions.push(
      eq(projectInvitationsTable.status, INVITATION_STATUS.ACCEPTED),
    );
  } else if (statusFilter === "rejected") {
    baseConditions.push(
      eq(projectInvitationsTable.status, INVITATION_STATUS.REJECTED),
    );
  } else {
    baseConditions.push(
      or(
        and(
          eq(projectInvitationsTable.status, INVITATION_STATUS.PENDING),
          gt(projectInvitationsTable.expiresAt, now),
        ),
        eq(projectInvitationsTable.status, INVITATION_STATUS.ACCEPTED),
        eq(projectInvitationsTable.status, INVITATION_STATUS.REJECTED),
      )!,
    );
  }

  return db
    .select({
      id: projectInvitationsTable.id,
      role: projectInvitationsTable.role,
      status: projectInvitationsTable.status,
      createdAt: projectInvitationsTable.createdAt,
      updatedAt: projectInvitationsTable.updatedAt,
      expiresAt: projectInvitationsTable.expiresAt,
      project: {
        id: projectsTable.id,
        title: projectsTable.title,
        description: projectsTable.description,
      },
      invitedBy: {
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
      },
    })
    .from(projectInvitationsTable)
    .innerJoin(projectsTable, eq(projectInvitationsTable.projectId, projectsTable.id))
    .innerJoin(usersTable, eq(projectInvitationsTable.invitedBy, usersTable.id))
    .where(and(...baseConditions))
    .orderBy(desc(projectInvitationsTable.createdAt));
}
