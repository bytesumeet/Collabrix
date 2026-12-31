import { and, asc, eq } from "drizzle-orm";
import { NOTIFICATION_TYPE, PROJECT_ROLE, STATUS_CODES } from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskActivitiesTable } from "../../db/schema/taskActivity.schema";
import { taskCommentsTable } from "../../db/schema/taskComment.schema";
import { usersTable } from "../../db/schema/user.schema";
import { ApiError } from "../../utils/apiError.util";
import {
  createNotifications,
  emitNotificationsCreated,
} from "../notifications/notification.service";
import { touchProjectActivity } from "../projects/project.service";
import { realtimeHub } from "../realtime/realtime.hub";

async function assertProjectTaskMember(
  projectId: string,
  taskId: string,
  requesterId: string,
) {
  const [[task], [membership]] = await Promise.all([
    db
      .select({
        id: tasksTable.id,
        projectId: tasksTable.projectId,
        title: tasksTable.title,
        assignedTo: tasksTable.assignedTo,
        createdBy: tasksTable.createdBy,
      })
      .from(tasksTable)
      .where(and(eq(tasksTable.id, taskId), eq(tasksTable.projectId, projectId)))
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
  ]);

  if (!task) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Task not found");
  }

  if (!membership) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You are not a member of this project",
    );
  }

  return {
    task,
    role: membership.role,
  };
}

export async function getTaskCommentsService(
  projectId: string,
  taskId: string,
  requesterId: string,
) {
  await assertProjectTaskMember(projectId, taskId, requesterId);

  return db
    .select({
      id: taskCommentsTable.id,
      taskId: taskCommentsTable.taskId,
      projectId: taskCommentsTable.projectId,
      content: taskCommentsTable.content,
      isEdited: taskCommentsTable.isEdited,
      createdAt: taskCommentsTable.createdAt,
      updatedAt: taskCommentsTable.updatedAt,
      author: {
        id: usersTable.id,
        username: usersTable.username,
      },
    })
    .from(taskCommentsTable)
    .innerJoin(usersTable, eq(taskCommentsTable.authorId, usersTable.id))
    .where(
      and(
        eq(taskCommentsTable.taskId, taskId),
        eq(taskCommentsTable.projectId, projectId),
      ),
    )
    .orderBy(asc(taskCommentsTable.createdAt));
}

export async function createTaskCommentService({
  projectId,
  taskId,
  authorId,
  content,
}: {
  projectId: string;
  taskId: string;
  authorId: string;
  content: string;
}) {
  const [{ task: taskInfo }, [commentAuthor]] = await Promise.all([
    assertProjectTaskMember(projectId, taskId, authorId),
    db
      .select({ id: usersTable.id, username: usersTable.username })
      .from(usersTable)
      .where(eq(usersTable.id, authorId))
      .limit(1),
  ]);

  const { created, createdNotifications } = await db.transaction(async (tx) => {
    const [comment] = await tx
      .insert(taskCommentsTable)
      .values({
        taskId,
        projectId,
        authorId,
        content,
      })
      .returning({
        id: taskCommentsTable.id,
        taskId: taskCommentsTable.taskId,
        projectId: taskCommentsTable.projectId,
        authorId: taskCommentsTable.authorId,
        content: taskCommentsTable.content,
        isEdited: taskCommentsTable.isEdited,
        createdAt: taskCommentsTable.createdAt,
        updatedAt: taskCommentsTable.updatedAt,
      });

    let insertedNotifications: Array<{
      id: string;
      recipientId: string;
      type: string;
    }> = [];

    if (taskInfo) {
      const recipientSet = new Set<string>();
      if (taskInfo.assignedTo) recipientSet.add(taskInfo.assignedTo);
      if (taskInfo.createdBy) recipientSet.add(taskInfo.createdBy);

      insertedNotifications = await createNotifications(
        tx,
        Array.from(recipientSet).map((recipientId) => ({
          recipientId,
          actorId: authorId,
          type: NOTIFICATION_TYPE.TASK_COMMENT_ADDED,
          title: "New Task Comment",
          message: commentAuthor
            ? `@${commentAuthor.username} commented on "${taskInfo.title}".`
            : `Someone commented on "${taskInfo.title}".`,
          projectId,
          taskId,
        })),
      );
    }

    await touchProjectActivity(tx, projectId);
    return { created: comment, createdNotifications: insertedNotifications };
  });

  void realtimeHub.emitToProject(projectId, "comment:created", {
    projectId,
    taskId,
    commentId: created.id,
  });
  void emitNotificationsCreated(createdNotifications);

  return {
    id: created.id,
    taskId: created.taskId,
    projectId: created.projectId,
    content: created.content,
    isEdited: created.isEdited,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
    author: commentAuthor
      ? { id: commentAuthor.id, username: commentAuthor.username }
      : { id: authorId, username: "unknown" },
  };
}

export async function updateTaskCommentService({
  projectId,
  taskId,
  commentId,
  requesterId,
  content,
}: {
  projectId: string;
  taskId: string;
  commentId: string;
  requesterId: string;
  content: string;
}) {
  const [, [existing], [author]] = await Promise.all([
    assertProjectTaskMember(projectId, taskId, requesterId),
    db
      .select({
        id: taskCommentsTable.id,
        authorId: taskCommentsTable.authorId,
      })
      .from(taskCommentsTable)
      .where(
        and(
          eq(taskCommentsTable.id, commentId),
          eq(taskCommentsTable.taskId, taskId),
          eq(taskCommentsTable.projectId, projectId),
        ),
      )
      .limit(1),
    db
      .select({
        id: usersTable.id,
        username: usersTable.username,
      })
      .from(usersTable)
      .where(eq(usersTable.id, requesterId))
      .limit(1),
  ]);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Comment not found");
  }

  if (existing.authorId !== requesterId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the comment author can edit this comment",
    );
  }

  const updated = await db.transaction(async (tx) => {
    const [comment] = await tx
      .update(taskCommentsTable)
      .set({
        content,
        isEdited: true,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(taskCommentsTable.id, commentId),
          eq(taskCommentsTable.taskId, taskId),
          eq(taskCommentsTable.projectId, projectId),
        ),
      )
      .returning({
        id: taskCommentsTable.id,
        taskId: taskCommentsTable.taskId,
        projectId: taskCommentsTable.projectId,
        authorId: taskCommentsTable.authorId,
        content: taskCommentsTable.content,
        isEdited: taskCommentsTable.isEdited,
        createdAt: taskCommentsTable.createdAt,
        updatedAt: taskCommentsTable.updatedAt,
      });

    await touchProjectActivity(tx, projectId);
    return comment;
  });

  void realtimeHub.emitToProject(projectId, "comment:updated", {
    projectId,
    taskId,
    commentId: updated.id,
  });

  return {
    id: updated.id,
    taskId: updated.taskId,
    projectId: updated.projectId,
    content: updated.content,
    isEdited: updated.isEdited,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    author: author ?? { id: updated.authorId, username: "unknown" },
  };
}

export async function deleteTaskCommentService({
  projectId,
  taskId,
  commentId,
  requesterId,
}: {
  projectId: string;
  taskId: string;
  commentId: string;
  requesterId: string;
}) {
  const { role } = await assertProjectTaskMember(projectId, taskId, requesterId);

  const [existing] = await db
    .select({
      id: taskCommentsTable.id,
      authorId: taskCommentsTable.authorId,
    })
    .from(taskCommentsTable)
    .where(
      and(
        eq(taskCommentsTable.id, commentId),
        eq(taskCommentsTable.taskId, taskId),
        eq(taskCommentsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Comment not found");
  }

  const canDelete =
    existing.authorId === requesterId ||
    role === PROJECT_ROLE.OWNER ||
    role === PROJECT_ROLE.ADMIN;

  if (!canDelete) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the comment author, project owners, or project admins can delete this comment",
    );
  }

  const deleted = await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(taskCommentsTable)
      .where(
        and(
          eq(taskCommentsTable.id, commentId),
          eq(taskCommentsTable.taskId, taskId),
          eq(taskCommentsTable.projectId, projectId),
        ),
      )
      .returning({
        id: taskCommentsTable.id,
        taskId: taskCommentsTable.taskId,
        projectId: taskCommentsTable.projectId,
      });

    await touchProjectActivity(tx, projectId);
    return removed;
  });

  if (deleted) {
    void realtimeHub.emitToProject(projectId, "comment:deleted", {
      projectId,
      taskId,
      commentId: deleted.id,
    });
  }

  return deleted;
}

export async function getTaskActivityService(
  projectId: string,
  taskId: string,
  requesterId: string,
) {
  await assertProjectTaskMember(projectId, taskId, requesterId);

  return db
    .select({
      id: taskActivitiesTable.id,
      taskId: taskActivitiesTable.taskId,
      projectId: taskActivitiesTable.projectId,
      eventType: taskActivitiesTable.eventType,
      metadata: taskActivitiesTable.metadata,
      createdAt: taskActivitiesTable.createdAt,
      actor: {
        id: usersTable.id,
        username: usersTable.username,
      },
    })
    .from(taskActivitiesTable)
    .innerJoin(usersTable, eq(taskActivitiesTable.actorId, usersTable.id))
    .where(
      and(
        eq(taskActivitiesTable.taskId, taskId),
        eq(taskActivitiesTable.projectId, projectId),
      ),
    )
    .orderBy(asc(taskActivitiesTable.createdAt));
}
