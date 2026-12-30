import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskActivitiesTable } from "../../db/schema/taskActivity.schema";
import {
  PROJECT_ROLE,
  STATUS_CODES,
  TASK_ACTIVITY_EVENT,
  TASK_PRIORITY,
  TASK_STATUS,
  type TaskActivityEventType,
  type TaskPriority,
  type TaskStatus,
} from "../../constants";
import { ApiError } from "../../utils/apiError.util";
import { touchProjectActivity } from "../projects/project.service";

export interface CreateTaskServiceInput {
  projectId: string;
  requesterId: string;
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  assignedTo?: string | null;
  dueDate?: Date | null;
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

  return db.transaction(async (tx) => {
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

    await touchProjectActivity(tx, projectId);
    return task;
  });
}

export async function getProjectTasksService(projectId: string, requesterId: string) {
  const [project] = await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!project) {
    throw new ApiError(STATUS_CODES.NOT_FOUND, "Project not found");
  }

  const [requesterMembership] = await db
    .select({ id: projectMembersTable.id })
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

  return db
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
    .orderBy(desc(tasksTable.createdAt));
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

  return task;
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
    throw new ApiError(STATUS_CODES.FORBIDDEN, "Only project owners and admins can update tasks");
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

  return db.transaction(async (tx) => {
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

    await touchProjectActivity(tx, task.projectId);
    return updatedTask;
  });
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

  return db.transaction(async (tx) => {
    const [deletedTask] = await tx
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
    return deletedTask;
  });
}

export async function getMyAssignedTasksService(requesterId: string) {
  return db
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
}
