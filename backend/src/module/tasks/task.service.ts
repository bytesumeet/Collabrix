import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskActivitiesTable } from "../../db/schema/taskActivity.schema";
import { taskSubmissionsTable } from "../../db/schema/taskSubmission.schema";
import {
  NOTIFICATION_TYPE,
  PROJECT_ROLE,
  STATUS_CODES,
  TASK_ACTIVITY_EVENT,
  TASK_PRIORITY,
  TASK_STATUS,
  TASK_SUBMISSION_STATUS,
  type TaskActivityEventType,
  type TaskPriority,
  type TaskStatus,
  type TaskSubmissionStatus,
} from "../../constants";
import { ApiError } from "../../utils/apiError.util";
import {
  createNotification,
  createNotifications,
  emitNotificationsCreated,
} from "../notifications/notification.service";
import { touchProjectActivity } from "../projects/project.service";
import { realtimeHub } from "../realtime/realtime.hub";

export interface CreateTaskServiceInput {
  projectId: string;
  requesterId: string;
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  assignedTo?: string | null;
  dueDate?: Date | null;
}

function toUtcDateDay(value: Date | string): string {
  return typeof value === "string"
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

function assertTaskDueDateNotInPast(
  taskDueDate: Date | string | null | undefined,
) {
  if (!taskDueDate) return;
  const taskDay = toUtcDateDay(taskDueDate);
  const todayDay = toUtcDateDay(new Date());
  if (taskDay < todayDay) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      "Task due date cannot be in the past",
    );
  }
}

function assertTaskDueDateWithinProjectDeadline(
  taskDueDate: Date | string | null | undefined,
  projectDueDate: Date | string | null | undefined,
) {
  if (!taskDueDate || !projectDueDate) return;
  const taskDay = toUtcDateDay(taskDueDate);
  const projectDay = toUtcDateDay(projectDueDate);
  if (taskDay > projectDay) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      `Task due date cannot be after the project deadline (${projectDay})`,
    );
  }
}

export async function createTaskService({
  projectId,
  requesterId,
  title,
  description,
  priority,
  assignedTo,
  dueDate,
}: CreateTaskServiceInput) {
  const [project] = await db
    .select({ id: projectsTable.id, dueDate: projectsTable.dueDate })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  assertTaskDueDateNotInPast(dueDate);
  assertTaskDueDateWithinProjectDeadline(dueDate, project.dueDate);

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
    throw new ApiError(STATUS_CODES.FORBIDDEN, "Only project owners and admins can create tasks");
  }

  if (assignedTo) {
    const [assigneeMembership] = await db
      .select({ id: projectMembersTable.id })
      .from(projectMembersTable)
      .where(
        and(
          eq(projectMembersTable.projectId, projectId),
          eq(projectMembersTable.userId, assignedTo),
        ),
      )
      .limit(1);

    if (!assigneeMembership) {
      throw new ApiError(
        STATUS_CODES.BAD_REQUEST,
        "Assigned user must be a member of this project",
      );
    }
  }

  const { createdTask, createdNotification } = await db.transaction(
    async (tx) => {
      const [task] = await tx
        .insert(tasksTable)
        .values({
          projectId,
          title,
          description: description ?? null,
          status: TASK_STATUS.TODO,
          priority: priority ?? TASK_PRIORITY.MEDIUM,
          assignedTo: assignedTo ?? null,
          createdBy: requesterId,
          dueDate: dueDate ?? null,
        })
        .returning({
          id: tasksTable.id,
          projectId: tasksTable.projectId,
          title: tasksTable.title,
          description: tasksTable.description,
          status: tasksTable.status,
          priority: tasksTable.priority,
          assignedTo: tasksTable.assignedTo,
          createdBy: tasksTable.createdBy,
          dueDate: tasksTable.dueDate,
          createdAt: tasksTable.createdAt,
          updatedAt: tasksTable.updatedAt,
        });

      await tx.insert(taskActivitiesTable).values({
        taskId: task.id,
        projectId,
        actorId: requesterId,
        eventType: TASK_ACTIVITY_EVENT.TASK_CREATED,
        metadata: { title: task.title },
      });

      let notif: { id: string; recipientId: string; type: string } | null =
        null;
      if (task.assignedTo) {
        notif = await createNotification(tx, {
          recipientId: task.assignedTo,
          actorId: requesterId,
          type: NOTIFICATION_TYPE.TASK_ASSIGNED,
          title: "New Task Assigned",
          message: `You were assigned to "${task.title}".`,
          projectId,
          taskId: task.id,
        });
      }

      await touchProjectActivity(tx, projectId);
      return { createdTask: task, createdNotification: notif };
    },
  );

  void realtimeHub.emitToProject(projectId, "task:created", {
    projectId,
    taskId: createdTask.id,
  });
  void realtimeHub.emitToProject(projectId, "activity:created", {
    projectId,
    taskId: createdTask.id,
    eventType: TASK_ACTIVITY_EVENT.TASK_CREATED,
  });
  if (createdNotification) {
    void emitNotificationsCreated([createdNotification]);
  }

  return createdTask;
}

async function attachLatestSubmissionStatus<T extends { id: string }>(
  tasks: T[],
): Promise<(T & { latestSubmissionStatus: TaskSubmissionStatus | null })[]> {
  if (tasks.length === 0) return [];

  const rows = await db
    .select({
      taskId: taskSubmissionsTable.taskId,
      reviewStatus: taskSubmissionsTable.reviewStatus,
    })
    .from(taskSubmissionsTable)
    .where(
      inArray(
        taskSubmissionsTable.taskId,
        tasks.map((t) => t.id),
      ),
    )
    .orderBy(
      desc(taskSubmissionsTable.submittedAt),
      desc(taskSubmissionsTable.createdAt),
    );

  const latestMap = new Map<string, TaskSubmissionStatus>();
  for (const row of rows) {
    if (!latestMap.has(row.taskId)) {
      latestMap.set(row.taskId, row.reviewStatus);
    }
  }

  return tasks.map((task) => ({
    ...task,
    latestSubmissionStatus: latestMap.get(task.id) ?? null,
  }));
}

export async function getProjectTasksService(projectId: string, requesterId: string) {
  const [[project], [requesterMembership], tasks] = await Promise.all([
    db
      .select({ id: projectsTable.id })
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
    db
      .select({
        id: tasksTable.id,
        projectId: tasksTable.projectId,
        title: tasksTable.title,
        description: tasksTable.description,
        status: tasksTable.status,
        priority: tasksTable.priority,
        assignedTo: tasksTable.assignedTo,
        createdBy: tasksTable.createdBy,
        dueDate: tasksTable.dueDate,
        createdAt: tasksTable.createdAt,
        updatedAt: tasksTable.updatedAt,
      })
      .from(tasksTable)
      .where(eq(tasksTable.projectId, projectId))
      .orderBy(desc(tasksTable.createdAt)),
  ]);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  return attachLatestSubmissionStatus(tasks);
}

export async function getTaskByIdService(taskId: string, requesterId: string, projectId?: string) {
  const [task] = await db
    .select({
      id: tasksTable.id,
      projectId: tasksTable.projectId,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      assignedTo: tasksTable.assignedTo,
      createdBy: tasksTable.createdBy,
      dueDate: tasksTable.dueDate,
      createdAt: tasksTable.createdAt,
      updatedAt: tasksTable.updatedAt,
    })
    .from(tasksTable)
    .where(
      projectId
        ? and(eq(tasksTable.id, taskId), eq(tasksTable.projectId, projectId))
        : eq(tasksTable.id, taskId),
    )
    .limit(1);

  if (!task) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Task not found");
  }

  const [requesterMembership] = await db
    .select({ id: projectMembersTable.id })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, task.projectId),
        eq(projectMembersTable.userId, requesterId),
      ),
    )
    .limit(1);

  if (!requesterMembership) {
    throw new ApiError(STATUS_CODES.FORBIDDEN, "You are not a member of this project");
  }

  const [hydrated] = await attachLatestSubmissionStatus([task]);
  return hydrated;
}

export interface UpdateTaskServiceInput {
  taskId: string;
  requesterId: string;
  projectId?: string;
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string | null;
  dueDate?: Date | null;
}

export async function updateTaskService({
  taskId,
  requesterId,
  projectId,
  title,
  description,
  status,
  priority,
  assignedTo,
  dueDate,
}: UpdateTaskServiceInput) {
  const updateData: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedTo?: string | null;
    dueDate?: Date | null;
  } = {};

  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (status !== undefined) updateData.status = status;
  if (priority !== undefined) updateData.priority = priority;
  if (assignedTo !== undefined) updateData.assignedTo = assignedTo;
  if (dueDate !== undefined) updateData.dueDate = dueDate;

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(STATUS_CODES.BAD_REQUEST, "At least one field must be provided");
  }

  const [task] = await db
    .select({
      id: tasksTable.id,
      projectId: tasksTable.projectId,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      assignedTo: tasksTable.assignedTo,
      dueDate: tasksTable.dueDate,
    })
    .from(tasksTable)
    .where(
      projectId
        ? and(eq(tasksTable.id, taskId), eq(tasksTable.projectId, projectId))
        : eq(tasksTable.id, taskId),
    )
    .limit(1);

  if (!task) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Task not found");
  }

  const [requesterMembership] = await db
    .select({ role: projectMembersTable.role })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, task.projectId),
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
    const isStatusOnlyUpdate =
      status !== undefined &&
      title === undefined &&
      description === undefined &&
      priority === undefined &&
      assignedTo === undefined &&
      dueDate === undefined;

    if (!isStatusOnlyUpdate) {
      throw new ApiError(
        STATUS_CODES.FORBIDDEN,
        "Only project owners and admins can update task details",
      );
    }

    if (task.assignedTo !== requesterId) {
      throw new ApiError(
        STATUS_CODES.FORBIDDEN,
        "You can only update the status of tasks assigned to you",
      );
    }
  }

  if (dueDate !== undefined && dueDate !== null) {
    const existingDueDay = task.dueDate ? toUtcDateDay(task.dueDate) : null;
    const nextDueDay = toUtcDateDay(dueDate);
    if (nextDueDay !== existingDueDay) {
      assertTaskDueDateNotInPast(dueDate);
    }

    const [project] = await db
      .select({ dueDate: projectsTable.dueDate })
      .from(projectsTable)
      .where(eq(projectsTable.id, task.projectId))
      .limit(1);

    assertTaskDueDateWithinProjectDeadline(dueDate, project?.dueDate);
  }

  if (assignedTo !== undefined && assignedTo !== null) {
    const [assigneeMembership] = await db
      .select({ id: projectMembersTable.id })
      .from(projectMembersTable)
      .where(
        and(
          eq(projectMembersTable.projectId, task.projectId),
          eq(projectMembersTable.userId, assignedTo),
        ),
      )
      .limit(1);

    if (!assigneeMembership) {
      throw new ApiError(
        STATUS_CODES.BAD_REQUEST,
        "Assigned user must be a member of this project",
      );
    }
  }

  const { result, activityEventTypes, emittedNotifications } =
    await db.transaction(async (tx) => {
    const [latestSubmission] = await tx
      .select({
        id: taskSubmissionsTable.id,
        reviewStatus: taskSubmissionsTable.reviewStatus,
      })
      .from(taskSubmissionsTable)
      .where(
        and(
          eq(taskSubmissionsTable.taskId, task.id),
          eq(taskSubmissionsTable.projectId, task.projectId),
        ),
      )
      .orderBy(
        desc(taskSubmissionsTable.submittedAt),
        desc(taskSubmissionsTable.createdAt),
      )
      .limit(1);

    const latestSubmissionStatus: TaskSubmissionStatus | null =
      latestSubmission?.reviewStatus ?? null;

    if (status === TASK_STATUS.COMPLETED) {
      if (
        !latestSubmission ||
        latestSubmission.reviewStatus !== TASK_SUBMISSION_STATUS.APPROVED
      ) {
        throw new ApiError(
          STATUS_CODES.BAD_REQUEST,
          "Task cannot be completed until its work submission has been approved.",
        );
      }
    }

    const [updatedTask] = await tx
      .update(tasksTable)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(tasksTable.id, task.id))
      .returning({
        id: tasksTable.id,
        projectId: tasksTable.projectId,
        title: tasksTable.title,
        description: tasksTable.description,
        status: tasksTable.status,
        priority: tasksTable.priority,
        assignedTo: tasksTable.assignedTo,
        createdBy: tasksTable.createdBy,
        dueDate: tasksTable.dueDate,
        createdAt: tasksTable.createdAt,
        updatedAt: tasksTable.updatedAt,
      });

    const activityRows: {
      taskId: string;
      projectId: string;
      actorId: string;
      eventType: TaskActivityEventType;
      metadata: Record<string, unknown>;
    }[] = [];

    if (status !== undefined && status !== task.status) {
      let eventType: TaskActivityEventType = TASK_ACTIVITY_EVENT.STATUS_CHANGED;
      if (status === TASK_STATUS.COMPLETED) {
        eventType = TASK_ACTIVITY_EVENT.TASK_COMPLETED;
      } else if (task.status === TASK_STATUS.COMPLETED) {
        eventType = TASK_ACTIVITY_EVENT.TASK_REOPENED;
      }
      activityRows.push({
        taskId: task.id,
        projectId: task.projectId,
        actorId: requesterId,
        eventType,
        metadata: { from: task.status, to: status },
      });
    }

    if (priority !== undefined && priority !== task.priority) {
      activityRows.push({
        taskId: task.id,
        projectId: task.projectId,
        actorId: requesterId,
        eventType: TASK_ACTIVITY_EVENT.PRIORITY_CHANGED,
        metadata: { from: task.priority, to: priority },
      });
    }

    if (assignedTo !== undefined && assignedTo !== task.assignedTo) {
      activityRows.push({
        taskId: task.id,
        projectId: task.projectId,
        actorId: requesterId,
        eventType: TASK_ACTIVITY_EVENT.ASSIGNEE_CHANGED,
        metadata: { from: task.assignedTo, to: assignedTo },
      });
    }

    const changedGeneralFields: string[] = [];
    if (title !== undefined && title !== task.title) {
      changedGeneralFields.push("title");
    }
    if (description !== undefined && description !== task.description) {
      changedGeneralFields.push("description");
    }
    if (
      dueDate !== undefined &&
      (dueDate ? dueDate.getTime() : null) !==
        (task.dueDate ? task.dueDate.getTime() : null)
    ) {
      changedGeneralFields.push("dueDate");
    }
    if (changedGeneralFields.length > 0) {
      activityRows.push({
        taskId: task.id,
        projectId: task.projectId,
        actorId: requesterId,
        eventType: TASK_ACTIVITY_EVENT.TASK_UPDATED,
        metadata: { fields: changedGeneralFields },
      });
    }

    if (activityRows.length > 0) {
      await tx.insert(taskActivitiesTable).values(activityRows);
    }

    const emittedNotifications: Array<{
      id: string;
      recipientId: string;
      type: string;
    }> = [];

    if (assignedTo !== undefined && assignedTo !== task.assignedTo && assignedTo !== null) {
      const assignNotif = await createNotification(tx, {
        recipientId: assignedTo,
        actorId: requesterId,
        type: NOTIFICATION_TYPE.TASK_ASSIGNMENT_CHANGED,
        title: "Task Assignment Updated",
        message: `You were assigned to "${updatedTask.title}".`,
        projectId: task.projectId,
        taskId: task.id,
      });
      if (assignNotif) emittedNotifications.push(assignNotif);
    }

    if (status !== undefined && status !== task.status) {
      const statusRecipients = new Set<string>();
      if (updatedTask.assignedTo) statusRecipients.add(updatedTask.assignedTo);
      if (updatedTask.createdBy) statusRecipients.add(updatedTask.createdBy);

      const statusNotifs = await createNotifications(
        tx,
        Array.from(statusRecipients).map((recipientId) => ({
          recipientId,
          actorId: requesterId,
          type: NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
          title: "Task Status Updated",
          message: `Task "${updatedTask.title}" moved to ${status.replace("_", " ")}.`,
          projectId: task.projectId,
          taskId: task.id,
        })),
      );
      emittedNotifications.push(...statusNotifs);
    }

    await touchProjectActivity(tx, task.projectId);
    return {
      result: {
        ...updatedTask,
        latestSubmissionStatus,
      },
      activityEventTypes: activityRows.map((row) => row.eventType),
      emittedNotifications,
    };
  });

  void realtimeHub.emitToProject(task.projectId, "task:updated", {
    projectId: task.projectId,
    taskId: task.id,
  });
  for (const eventType of activityEventTypes) {
    void realtimeHub.emitToProject(task.projectId, "activity:created", {
      projectId: task.projectId,
      taskId: task.id,
      eventType,
    });
  }
  void emitNotificationsCreated(emittedNotifications);

  return result;
}

export async function deleteTaskService(
  taskId: string,
  requesterId: string,
  projectId?: string,
) {
  const [task] = await db
    .select({
      id: tasksTable.id,
      projectId: tasksTable.projectId,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      assignedTo: tasksTable.assignedTo,
      dueDate: tasksTable.dueDate,
    })
    .from(tasksTable)
    .where(
      projectId
        ? and(eq(tasksTable.id, taskId), eq(tasksTable.projectId, projectId))
        : eq(tasksTable.id, taskId),
    )
    .limit(1);

  if (!task) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Task not found");
  }

  const [requesterMembership] = await db
    .select({ role: projectMembersTable.role })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, task.projectId),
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
      "Only project owners and admins can delete tasks",
    );
  }

  const deletedTask = await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(tasksTable)
      .where(eq(tasksTable.id, task.id))
      .returning({
        id: tasksTable.id,
        projectId: tasksTable.projectId,
        title: tasksTable.title,
        description: tasksTable.description,
        status: tasksTable.status,
        priority: tasksTable.priority,
        assignedTo: tasksTable.assignedTo,
        createdBy: tasksTable.createdBy,
        dueDate: tasksTable.dueDate,
        createdAt: tasksTable.createdAt,
        updatedAt: tasksTable.updatedAt,
      });

    await touchProjectActivity(tx, task.projectId);
    return deleted;
  });

  if (deletedTask) {
    void realtimeHub.emitToProject(task.projectId, "task:deleted", {
      projectId: task.projectId,
      taskId: deletedTask.id,
    });
  }

  return deletedTask;
}

export async function getMyAssignedTasksService(requesterId: string) {
  const tasks = await db
    .select({
      id: tasksTable.id,
      projectId: tasksTable.projectId,
      title: tasksTable.title,
      description: tasksTable.description,
      status: tasksTable.status,
      priority: tasksTable.priority,
      assignedTo: tasksTable.assignedTo,
      createdBy: tasksTable.createdBy,
      dueDate: tasksTable.dueDate,
      createdAt: tasksTable.createdAt,
      updatedAt: tasksTable.updatedAt,
    })
    .from(tasksTable)
    .innerJoin(
      projectMembersTable,
      and(
        eq(projectMembersTable.projectId, tasksTable.projectId),
        eq(projectMembersTable.userId, requesterId),
      ),
    )
    .where(eq(tasksTable.assignedTo, requesterId))
    .orderBy(desc(tasksTable.createdAt));

  return attachLatestSubmissionStatus(tasks);
}
