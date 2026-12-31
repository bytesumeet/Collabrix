import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { NOTIFICATION_TYPE, PROJECT_ROLE, TASK_STATUS } from "../../constants";
import { db } from "../../db";
import { notificationsTable } from "../../db/schema/notification.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { usersTable } from "../../db/schema/user.schema";
import { realtimeHub } from "../realtime/realtime.hub";
import { processTaskDeadlineNotifications } from "./taskDeadlineReminder.service";

interface TestUser {
  id: string;
  username: string;
  email: string;
  cookie: string;
}

const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const createdUserIds: string[] = [];
const createdProjectIds: string[] = [];

async function createVerifiedUser(label: string): Promise<TestUser> {
  const username = `dl_${label}_${suffix}`.slice(0, 45);
  const email = `dl_${label}_${suffix}@example.com`;
  const passwordHash = await Bun.password.hash("TestPass123!");

  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      email,
      password: passwordHash,
      isEmailVerified: true,
    })
    .returning({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
    });

  createdUserIds.push(user.id);

  const token = await sign(
    {
      sub: user.id,
      email: user.email,
      tokenVersion: 0,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    JWT_ACCESS_TOKEN_SECRET,
  );

  return {
    ...user,
    cookie: `accessToken=${token}`,
  };
}

let owner: TestUser;
let assigneeA: TestUser;
let assigneeB: TestUser;
let projectId: string;
const projectTitle = `Deadline Project ${suffix}`;

beforeAll(async () => {
  [owner, assigneeA, assigneeB] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("assA"),
    createVerifiedUser("assB"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: projectTitle,
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: assigneeA.id, role: PROJECT_ROLE.MEMBER },
    { projectId, userId: assigneeB.id, role: PROJECT_ROLE.MEMBER },
  ]);
});

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await db
      .delete(notificationsTable)
      .where(inArray(notificationsTable.recipientId, createdUserIds));
  }
  if (createdProjectIds.length > 0) {
    await db
      .delete(projectsTable)
      .where(inArray(projectsTable.id, createdProjectIds));
  }
  if (createdUserIds.length > 0) {
    await db
      .delete(usersTable)
      .where(inArray(usersTable.id, createdUserIds));
  }
});

describe("Task due-date reminders and overdue notifications", () => {
  it("generates tomorrow, today, and overdue reminders without duplicates, ignores completed tasks, and handles due date changes + reassignments + SSE", async () => {
    const fixedNow = new Date("2027-06-15T10:00:00.000Z");

    const [tomorrowTask, todayTask, overdueTask, completedTask] = await db
      .insert(tasksTable)
      .values([
        {
          projectId,
          title: "Tomorrow Task",
          assignedTo: assigneeA.id,
          createdBy: owner.id,
          status: TASK_STATUS.TODO,
          dueDate: new Date("2027-06-16T00:00:00.000Z"),
        },
        {
          projectId,
          title: "Today Task",
          assignedTo: assigneeA.id,
          createdBy: owner.id,
          status: TASK_STATUS.IN_PROGRESS,
          dueDate: new Date("2027-06-15T00:00:00.000Z"),
        },
        {
          projectId,
          title: "Overdue Task",
          assignedTo: assigneeA.id,
          createdBy: owner.id,
          status: TASK_STATUS.TODO,
          dueDate: new Date("2027-06-13T00:00:00.000Z"),
        },
        {
          projectId,
          title: "Completed Task",
          assignedTo: assigneeA.id,
          createdBy: owner.id,
          status: TASK_STATUS.COMPLETED,
          dueDate: new Date("2027-06-13T00:00:00.000Z"),
        },
      ])
      .returning({ id: tasksTable.id });

    // Register SSE client for assigneeA
    const receivedEvents: string[] = [];
    const unregister = realtimeHub.register({
      id: `test-sse-${suffix}`,
      userId: assigneeA.id,
      send: (event) => {
        receivedEvents.push(event);
      },
      close: () => {},
    });

    try {
      const firstRun = await processTaskDeadlineNotifications(
        fixedNow,
        projectId,
      );
      expect(firstRun.length).toBe(3);
      expect(receivedEvents).toContain("notification:created");

      // Duplicate scheduler execution produces 0 new notifications
      const secondRun = await processTaskDeadlineNotifications(
        fixedNow,
        projectId,
      );
      expect(secondRun.length).toBe(0);

      // Verify unread count and notification contents for assigneeA
      const unreadRes = await app.request(
        "/api/v1/notifications/unread-count",
        { headers: { Cookie: assigneeA.cookie } },
      );
      expect(unreadRes.status).toBe(200);
      const unreadBody = (await unreadRes.json()) as {
        data: { unreadCount: number };
      };
      expect(unreadBody.data.unreadCount).toBe(3);

      const listRes = await app.request("/api/v1/notifications", {
        headers: { Cookie: assigneeA.cookie },
      });
      expect(listRes.status).toBe(200);
      const listBody = (await listRes.json()) as {
        data: Array<{
          type: string;
          taskId: string;
          message: string;
        }>;
      };

      const types = listBody.data.map((n) => n.type);
      expect(types).toContain(NOTIFICATION_TYPE.TASK_DUE_TOMORROW);
      expect(types).toContain(NOTIFICATION_TYPE.TASK_DUE_TODAY);
      expect(types).toContain(NOTIFICATION_TYPE.TASK_OVERDUE);
      expect(listBody.data.some((n) => n.taskId === completedTask.id)).toBe(
        false,
      );
      expect(
        listBody.data.find((n) => n.taskId === tomorrowTask.id)?.message,
      ).toContain(projectTitle);

      // Owner (not assigned) and assigneeB receive 0 notifications
      const bUnreadRes = await app.request(
        "/api/v1/notifications/unread-count",
        { headers: { Cookie: assigneeB.cookie } },
      );
      const bUnread = (await bUnreadRes.json()) as {
        data: { unreadCount: number };
      };
      expect(bUnread.data.unreadCount).toBe(0);

      // Change dueDate on todayTask to tomorrow -> generates new tomorrow reminder
      await db
        .update(tasksTable)
        .set({ dueDate: new Date("2027-06-16T00:00:00.000Z") })
        .where(eq(tasksTable.id, todayTask.id));

      const afterDueChange = await processTaskDeadlineNotifications(
        fixedNow,
        projectId,
      );
      expect(afterDueChange.length).toBe(1);
      expect(afterDueChange[0].type).toBe(NOTIFICATION_TYPE.TASK_DUE_TOMORROW);

      // Reassign overdueTask to assigneeB -> notifies assigneeB
      await db
        .update(tasksTable)
        .set({ assignedTo: assigneeB.id })
        .where(eq(tasksTable.id, overdueTask.id));

      const afterReassign = await processTaskDeadlineNotifications(
        fixedNow,
        projectId,
      );
      expect(afterReassign.length).toBe(1);
      expect(afterReassign[0].recipientId).toBe(assigneeB.id);
      expect(afterReassign[0].type).toBe(NOTIFICATION_TYPE.TASK_OVERDUE);
    } finally {
      unregister();
    }
  });
});
