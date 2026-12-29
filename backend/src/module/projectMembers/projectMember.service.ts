import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { usersTable } from "../../db/schema/user.schema";
import { PROJECT_ROLE, STATUS_CODES } from "../../constants";
import { ApiError } from "../../utils/apiError.util";

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}

export async function addProjectMemberService(
  projectId: string,
  requesterId: string,
  targetUserId: string,
) {
  const [project] = await db
    .select({ id: projectsTable.id })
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
      "Only project owners and admins can add members",
    );
  }

  const [targetUser] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.id, targetUserId))
    .limit(1);

  if (!targetUser) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "User not found");
  }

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

  try {
    const [newMember] = await db
      .insert(projectMembersTable)
      .values({
        projectId,
        userId: targetUserId,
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

    return newMember;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(STATUS_CODES.CONFLICT, "User is already a member of this project");
    }
    throw error;
  }
}
