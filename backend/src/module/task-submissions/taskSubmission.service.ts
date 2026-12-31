import { and, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  NOTIFICATION_TYPE,
  PROJECT_ROLE,
  STATUS_CODES,
  TASK_ACTIVITY_EVENT,
  TASK_SUBMISSION_STATUS,
} from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskActivitiesTable } from "../../db/schema/taskActivity.schema";
import { taskSubmissionsTable } from "../../db/schema/taskSubmission.schema";
import { usersTable } from "../../db/schema/user.schema";
import { ApiError } from "../../utils/apiError.util";

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const err = error as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
}
import {
  createNotification,
  createNotifications,
  emitNotificationsCreated,
} from "../notifications/notification.service";
import { touchProjectActivity } from "../projects/project.service";
import { realtimeHub } from "../realtime/realtime.hub";

const submitterUsers = alias(usersTable, "submitter_users");
const reviewerUsers = alias(usersTable, "reviewer_users");
const reviewerMembers = alias(projectMembersTable, "reviewer_members");

type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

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

  return { task, membership };
}

async function isAssignedToProjectAdmin(
  projectId: string,
  userId: string | null,
): Promise<boolean> {
  if (!userId) return false;
  const [membership] = await db
    .select({ role: projectMembersTable.role })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, projectId),
        eq(projectMembersTable.userId, userId),
      ),
    )
    .limit(1);

  return membership?.role === PROJECT_ROLE.ADMIN;
}

async function getProjectReviewerIds(
  projectId: string,
  taskAssignedTo: string | null,
): Promise<string[]> {
  const reviewers = await db
    .select({
      userId: projectMembersTable.userId,
      role: projectMembersTable.role,
    })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, projectId),
        inArray(projectMembersTable.role, [
          PROJECT_ROLE.OWNER,
          PROJECT_ROLE.ADMIN,
        ]),
      ),
    );

  const assignedToAdmin = Boolean(
    taskAssignedTo &&
      reviewers.some(
        (r) => r.userId === taskAssignedTo && r.role === PROJECT_ROLE.ADMIN,
      ),
  );

  return reviewers
    .filter((r) => (assignedToAdmin ? r.role === PROJECT_ROLE.OWNER : true))
    .map((reviewer) => reviewer.userId);
}

async function assertCanReviewTaskSubmission(
  projectId: string,
  taskAssignedTo: string | null,
  submitterId: string,
  requesterId: string,
  requesterRole: string,
) {
  if (submitterId === requesterId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "You cannot review your own submission",
    );
  }

  if (
    requesterRole !== PROJECT_ROLE.OWNER &&
    requesterRole !== PROJECT_ROLE.ADMIN
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only project owners and admins can review submissions",
    );
  }

  const [assignedToAdmin, submittedByAdmin] = await Promise.all([
    isAssignedToProjectAdmin(projectId, taskAssignedTo),
    submitterId !== taskAssignedTo
      ? isAssignedToProjectAdmin(projectId, submitterId)
      : Promise.resolve(false),
  ]);
  if ((assignedToAdmin || submittedByAdmin) && requesterRole !== PROJECT_ROLE.OWNER) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Submissions for tasks assigned to a project admin can only be reviewed by the project owner",
    );
  }
}

async function getHydratedSubmission(executor: DbOrTx, submissionId: string) {
  const [row] = await executor
    .select({
      id: taskSubmissionsTable.id,
      taskId: taskSubmissionsTable.taskId,
      projectId: taskSubmissionsTable.projectId,
      description: taskSubmissionsTable.description,
      reviewStatus: taskSubmissionsTable.reviewStatus,
      reviewFeedback: taskSubmissionsTable.reviewFeedback,
      submittedAt: taskSubmissionsTable.submittedAt,
      reviewedAt: taskSubmissionsTable.reviewedAt,
      createdAt: taskSubmissionsTable.createdAt,
      updatedAt: taskSubmissionsTable.updatedAt,
      submitterId: submitterUsers.id,
      submitterUsername: submitterUsers.username,
      reviewerId: reviewerUsers.id,
      reviewerUsername: reviewerUsers.username,
      reviewerRole: reviewerMembers.role,
    })
    .from(taskSubmissionsTable)
    .innerJoin(
      submitterUsers,
      eq(taskSubmissionsTable.submitterId, submitterUsers.id),
    )
    .leftJoin(
      reviewerUsers,
      eq(taskSubmissionsTable.reviewerId, reviewerUsers.id),
    )
    .leftJoin(
      reviewerMembers,
      and(
        eq(reviewerMembers.projectId, taskSubmissionsTable.projectId),
        eq(reviewerMembers.userId, taskSubmissionsTable.reviewerId),
      ),
    )
    .where(eq(taskSubmissionsTable.id, submissionId))
    .limit(1);

  if (!row) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Submission not found");
  }

  return {
    id: row.id,
    taskId: row.taskId,
    projectId: row.projectId,
    description: row.description,
    reviewStatus: row.reviewStatus,
    reviewFeedback: row.reviewFeedback,
    submittedAt: row.submittedAt,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    submitter: {
      id: row.submitterId,
      username: row.submitterUsername,
    },
    reviewer:
      row.reviewerId && row.reviewerUsername
        ? {
            id: row.reviewerId,
            username: row.reviewerUsername,
            role: row.reviewerRole ?? null,
          }
        : null,
  };
}

export async function getTaskSubmissionsService(
  projectId: string,
  taskId: string,
  requesterId: string,
) {
  await assertProjectTaskMember(projectId, taskId, requesterId);

  const rows = await db
    .select({
      id: taskSubmissionsTable.id,
      taskId: taskSubmissionsTable.taskId,
      projectId: taskSubmissionsTable.projectId,
      description: taskSubmissionsTable.description,
      reviewStatus: taskSubmissionsTable.reviewStatus,
      reviewFeedback: taskSubmissionsTable.reviewFeedback,
      submittedAt: taskSubmissionsTable.submittedAt,
      reviewedAt: taskSubmissionsTable.reviewedAt,
      createdAt: taskSubmissionsTable.createdAt,
      updatedAt: taskSubmissionsTable.updatedAt,
      submitterId: submitterUsers.id,
      submitterUsername: submitterUsers.username,
      reviewerId: reviewerUsers.id,
      reviewerUsername: reviewerUsers.username,
      reviewerRole: reviewerMembers.role,
    })
    .from(taskSubmissionsTable)
    .innerJoin(
      submitterUsers,
      eq(taskSubmissionsTable.submitterId, submitterUsers.id),
    )
    .leftJoin(
      reviewerUsers,
      eq(taskSubmissionsTable.reviewerId, reviewerUsers.id),
    )
    .leftJoin(
      reviewerMembers,
      and(
        eq(reviewerMembers.projectId, taskSubmissionsTable.projectId),
        eq(reviewerMembers.userId, taskSubmissionsTable.reviewerId),
      ),
    )
    .where(
      and(
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    )
    .orderBy(
      desc(taskSubmissionsTable.submittedAt),
      desc(taskSubmissionsTable.createdAt),
    );

  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    projectId: row.projectId,
    description: row.description,
    reviewStatus: row.reviewStatus,
    reviewFeedback: row.reviewFeedback,
    submittedAt: row.submittedAt,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    submitter: {
      id: row.submitterId,
      username: row.submitterUsername,
    },
    reviewer:
      row.reviewerId && row.reviewerUsername
        ? {
            id: row.reviewerId,
            username: row.reviewerUsername,
            role: row.reviewerRole ?? null,
          }
        : null,
  }));
}

export async function getTaskSubmissionByIdService(
  projectId: string,
  taskId: string,
  submissionId: string,
  requesterId: string,
) {
  await assertProjectTaskMember(projectId, taskId, requesterId);

  const [existing] = await db
    .select({ id: taskSubmissionsTable.id })
    .from(taskSubmissionsTable)
    .where(
      and(
        eq(taskSubmissionsTable.id, submissionId),
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!existing) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Submission not found");
  }

  return getHydratedSubmission(db, existing.id);
}

export async function createTaskSubmissionService(
  projectId: string,
  taskId: string,
  requesterId: string,
  description: string,
) {
  const { task, membership } = await assertProjectTaskMember(
    projectId,
    taskId,
    requesterId,
  );

  if (task.assignedTo !== null) {
    if (task.assignedTo !== requesterId) {
      throw new ApiError(
        STATUS_CODES.FORBIDDEN,
        "Only the assigned user can submit work for this task",
      );
    }
  } else if (
    membership.role !== PROJECT_ROLE.OWNER &&
    membership.role !== PROJECT_ROLE.ADMIN
  ) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only project owners and admins can submit work for unassigned tasks",
    );
  }

  const existingSubmissions = await db
    .select({
      id: taskSubmissionsTable.id,
      reviewStatus: taskSubmissionsTable.reviewStatus,
    })
    .from(taskSubmissionsTable)
    .where(
      and(
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    );

  if (
    existingSubmissions.some(
      (item) => item.reviewStatus === TASK_SUBMISSION_STATUS.PENDING_REVIEW,
    )
  ) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "A submission is already pending review for this task",
    );
  }

  if (
    existingSubmissions.some(
      (item) => item.reviewStatus === TASK_SUBMISSION_STATUS.APPROVED,
    )
  ) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "This task already has an approved submission",
    );
  }

  const reviewerIds = await getProjectReviewerIds(projectId, task.assignedTo);

  const now = new Date();

  let created: Awaited<ReturnType<typeof getHydratedSubmission>>;
  let createdNotifications: Awaited<ReturnType<typeof createNotifications>>;

  try {
    ({ created, createdNotifications } = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(taskSubmissionsTable)
        .values({
          taskId,
          projectId,
          submitterId: requesterId,
          description,
          reviewStatus: TASK_SUBMISSION_STATUS.PENDING_REVIEW,
          submittedAt: now,
        })
        .returning({ id: taskSubmissionsTable.id });

      const notifs = await createNotifications(
        tx,
        reviewerIds.map((reviewerId) => ({
          recipientId: reviewerId,
          actorId: requesterId,
          type: NOTIFICATION_TYPE.TASK_SUBMISSION_RECEIVED,
          title: "Review Required: Work Submitted",
          message: `Work was submitted for "${task.title}" and is waiting for your review.`,
          projectId,
          taskId,
          submissionId: inserted.id,
        })),
      );

      await tx.insert(taskActivitiesTable).values({
        taskId,
        projectId,
        actorId: requesterId,
        eventType: TASK_ACTIVITY_EVENT.SUBMISSION_CREATED,
        metadata: { submissionId: inserted.id },
      });

      await touchProjectActivity(tx, projectId);

      const hydrated = await getHydratedSubmission(tx, inserted.id);
      return { created: hydrated, createdNotifications: notifs };
    }));
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "An active submission already exists for this task",
      );
    }
    throw error;
  }

  void realtimeHub.emitToProject(projectId, "submission:created", {
    projectId,
    taskId,
    submissionId: created.id,
  });
  void realtimeHub.emitToProject(projectId, "activity:created", {
    projectId,
    taskId,
    eventType: TASK_ACTIVITY_EVENT.SUBMISSION_CREATED,
  });
  void emitNotificationsCreated(createdNotifications);

  return created;
}

export async function resubmitTaskSubmissionService(
  projectId: string,
  taskId: string,
  submissionId: string,
  requesterId: string,
  description: string,
) {
  const { task } = await assertProjectTaskMember(projectId, taskId, requesterId);

  const [submission] = await db
    .select({
      id: taskSubmissionsTable.id,
      submitterId: taskSubmissionsTable.submitterId,
      reviewStatus: taskSubmissionsTable.reviewStatus,
    })
    .from(taskSubmissionsTable)
    .where(
      and(
        eq(taskSubmissionsTable.id, submissionId),
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!submission) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Submission not found");
  }

  if (submission.submitterId !== requesterId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the original submitter can resubmit this submission",
    );
  }

  if (task.assignedTo !== null && task.assignedTo !== requesterId) {
    throw new ApiError(
      STATUS_CODES.FORBIDDEN,
      "Only the currently assigned user can resubmit work for this task",
    );
  }

  if (submission.reviewStatus !== TASK_SUBMISSION_STATUS.CHANGES_REQUESTED) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "Only submissions with requested changes can be resubmitted",
    );
  }

  const reviewerIds = await getProjectReviewerIds(
    projectId,
    task.assignedTo ?? submission.submitterId,
  );
  const now = new Date();

  const { updated, createdNotifications } = await db.transaction(async (tx) => {
    const [updatedRow] = await tx
      .update(taskSubmissionsTable)
      .set({
        description,
        reviewStatus: TASK_SUBMISSION_STATUS.PENDING_REVIEW,
        reviewerId: null,
        reviewFeedback: null,
        reviewedAt: null,
        submittedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(taskSubmissionsTable.id, submission.id),
          eq(
            taskSubmissionsTable.reviewStatus,
            TASK_SUBMISSION_STATUS.CHANGES_REQUESTED,
          ),
        ),
      )
      .returning({ id: taskSubmissionsTable.id });

    if (!updatedRow) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Only submissions with requested changes can be resubmitted",
      );
    }

    const notifs = await createNotifications(
      tx,
      reviewerIds.map((reviewerId) => ({
        recipientId: reviewerId,
        actorId: requesterId,
        type: NOTIFICATION_TYPE.TASK_SUBMISSION_RECEIVED,
        title: "Review Required: Work Resubmitted",
        message: `Updated work was resubmitted for "${task.title}" and is waiting for your review.`,
        projectId,
        taskId,
        submissionId: submission.id,
      })),
    );

    await tx.insert(taskActivitiesTable).values({
      taskId,
      projectId,
      actorId: requesterId,
      eventType: TASK_ACTIVITY_EVENT.SUBMISSION_RESUBMITTED,
      metadata: { submissionId: submission.id },
    });

    await touchProjectActivity(tx, projectId);

    const hydrated = await getHydratedSubmission(tx, submission.id);
    return { updated: hydrated, createdNotifications: notifs };
  });

  void realtimeHub.emitToProject(projectId, "submission:created", {
    projectId,
    taskId,
    submissionId: updated.id,
  });
  void realtimeHub.emitToProject(projectId, "activity:created", {
    projectId,
    taskId,
    eventType: TASK_ACTIVITY_EVENT.SUBMISSION_RESUBMITTED,
  });
  void emitNotificationsCreated(createdNotifications);

  return updated;
}

export async function approveTaskSubmissionService(
  projectId: string,
  taskId: string,
  submissionId: string,
  requesterId: string,
  feedback?: string,
) {
  const { task, membership } = await assertProjectTaskMember(
    projectId,
    taskId,
    requesterId,
  );

  const [submission] = await db
    .select({
      id: taskSubmissionsTable.id,
      submitterId: taskSubmissionsTable.submitterId,
      reviewStatus: taskSubmissionsTable.reviewStatus,
    })
    .from(taskSubmissionsTable)
    .where(
      and(
        eq(taskSubmissionsTable.id, submissionId),
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!submission) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Submission not found");
  }

  await assertCanReviewTaskSubmission(
    projectId,
    task.assignedTo,
    submission.submitterId,
    requesterId,
    membership.role,
  );

  if (submission.reviewStatus !== TASK_SUBMISSION_STATUS.PENDING_REVIEW) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "Only pending submissions can be approved",
    );
  }

  const now = new Date();

  const { updated, createdNotification } = await db.transaction(async (tx) => {
    const [updatedRow] = await tx
      .update(taskSubmissionsTable)
      .set({
        reviewStatus: TASK_SUBMISSION_STATUS.APPROVED,
        reviewerId: requesterId,
        reviewFeedback: feedback ?? null,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(taskSubmissionsTable.id, submission.id),
          eq(
            taskSubmissionsTable.reviewStatus,
            TASK_SUBMISSION_STATUS.PENDING_REVIEW,
          ),
        ),
      )
      .returning({ id: taskSubmissionsTable.id });

    if (!updatedRow) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Only pending submissions can be approved",
      );
    }

    const notif = await createNotification(tx, {
      recipientId: submission.submitterId,
      actorId: requesterId,
      type: NOTIFICATION_TYPE.TASK_SUBMISSION_APPROVED,
      title: "Submission Approved",
      message: feedback
        ? `Your work submission was approved: "${feedback}"`
        : "Your work submission was approved.",
      projectId,
      taskId,
      submissionId: submission.id,
    });

    await tx.insert(taskActivitiesTable).values({
      taskId,
      projectId,
      actorId: requesterId,
      eventType: TASK_ACTIVITY_EVENT.SUBMISSION_APPROVED,
      metadata: {
        submissionId: submission.id,
        ...(feedback ? { feedback } : {}),
      },
    });

    await touchProjectActivity(tx, projectId);

    const hydrated = await getHydratedSubmission(tx, submission.id);
    return { updated: hydrated, createdNotification: notif };
  });

  void realtimeHub.emitToProject(projectId, "submission:reviewed", {
    projectId,
    taskId,
    submissionId: updated.id,
    reviewStatus: TASK_SUBMISSION_STATUS.APPROVED,
  });
  void realtimeHub.emitToProject(projectId, "activity:created", {
    projectId,
    taskId,
    eventType: TASK_ACTIVITY_EVENT.SUBMISSION_APPROVED,
  });
  if (createdNotification) {
    void emitNotificationsCreated([createdNotification]);
  }

  return updated;
}

export async function requestChangesTaskSubmissionService(
  projectId: string,
  taskId: string,
  submissionId: string,
  requesterId: string,
  feedback: string,
) {
  const { task, membership } = await assertProjectTaskMember(
    projectId,
    taskId,
    requesterId,
  );

  const [submission] = await db
    .select({
      id: taskSubmissionsTable.id,
      submitterId: taskSubmissionsTable.submitterId,
      reviewStatus: taskSubmissionsTable.reviewStatus,
    })
    .from(taskSubmissionsTable)
    .where(
      and(
        eq(taskSubmissionsTable.id, submissionId),
        eq(taskSubmissionsTable.taskId, taskId),
        eq(taskSubmissionsTable.projectId, projectId),
      ),
    )
    .limit(1);

  if (!submission) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Submission not found");
  }

  await assertCanReviewTaskSubmission(
    projectId,
    task.assignedTo,
    submission.submitterId,
    requesterId,
    membership.role,
  );

  if (submission.reviewStatus !== TASK_SUBMISSION_STATUS.PENDING_REVIEW) {
    throw new ApiError(
      STATUS_CODES.CONFLICT,
      "Changes can only be requested for pending submissions",
    );
  }

  const now = new Date();

  const { updated, createdNotification } = await db.transaction(async (tx) => {
    const [updatedRow] = await tx
      .update(taskSubmissionsTable)
      .set({
        reviewStatus: TASK_SUBMISSION_STATUS.CHANGES_REQUESTED,
        reviewerId: requesterId,
        reviewFeedback: feedback,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(taskSubmissionsTable.id, submission.id),
          eq(
            taskSubmissionsTable.reviewStatus,
            TASK_SUBMISSION_STATUS.PENDING_REVIEW,
          ),
        ),
      )
      .returning({ id: taskSubmissionsTable.id });

    if (!updatedRow) {
      throw new ApiError(
        STATUS_CODES.CONFLICT,
        "Changes can only be requested for pending submissions",
      );
    }

    const notif = await createNotification(tx, {
      recipientId: submission.submitterId,
      actorId: requesterId,
      type: NOTIFICATION_TYPE.TASK_SUBMISSION_CHANGES_REQUESTED,
      title: "Changes Requested on Submission",
      message: `Changes requested on your work submission: "${feedback}"`,
      projectId,
      taskId,
      submissionId: submission.id,
    });

    await tx.insert(taskActivitiesTable).values({
      taskId,
      projectId,
      actorId: requesterId,
      eventType: TASK_ACTIVITY_EVENT.SUBMISSION_CHANGES_REQUESTED,
      metadata: {
        submissionId: submission.id,
        feedback,
      },
    });

    await touchProjectActivity(tx, projectId);

    const hydrated = await getHydratedSubmission(tx, submission.id);
    return { updated: hydrated, createdNotification: notif };
  });

  void realtimeHub.emitToProject(projectId, "submission:reviewed", {
    projectId,
    taskId,
    submissionId: updated.id,
    reviewStatus: TASK_SUBMISSION_STATUS.CHANGES_REQUESTED,
  });
  void realtimeHub.emitToProject(projectId, "activity:created", {
    projectId,
    taskId,
    eventType: TASK_ACTIVITY_EVENT.SUBMISSION_CHANGES_REQUESTED,
  });
  if (createdNotification) {
    void emitNotificationsCreated([createdNotification]);
  }

  return updated;
}
