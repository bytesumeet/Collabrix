import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { NOTIFICATION_TYPE, PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { notificationsTable } from "../../db/schema/notification.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { usersTable } from "../../db/schema/user.schema";
import { createTaskCommentService } from "../task-collaborations/taskCollaboration.service";
import {
  approveTaskSubmissionService,
  createTaskSubmissionService,
  requestChangesTaskSubmissionService,
  resubmitTaskSubmissionService,
} from "../task-submissions/taskSubmission.service";
import { createTaskService, updateTaskService } from "../tasks/task.service";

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
  const username = `nt_${label}_${suffix}`.slice(0, 45);
  const email = `nt_${label}_${suffix}@example.com`;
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
let memberA: TestUser;
let memberB: TestUser;
let projectId: string;
let taskId: string;

beforeAll(async () => {
  [owner, memberA, memberB] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("mema"),
    createVerifiedUser("memb"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: `Notifications Test ${suffix}`,
      description: "Integration test project",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: memberA.id, role: PROJECT_ROLE.MEMBER },
    { projectId, userId: memberB.id, role: PROJECT_ROLE.MEMBER },
  ]);
});

afterAll(async () => {
  if (createdProjectIds.length > 0) {
    await db
      .delete(projectsTable)
      .where(inArray(projectsTable.id, createdProjectIds));
  }
  if (createdUserIds.length > 0) {
    await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
  }
});

describe("Notifications API & Event Triggers", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await app.request("/api/v1/notifications");
    expect(res.status).toBe(401);

    const countRes = await app.request("/api/v1/notifications/unread-count");
    expect(countRes.status).toBe(401);
  });

  it("creates notifications for task assignment, comment, and submission review without self-notifications", async () => {
    // Owner assigns task to memberA -> memberA gets task_assigned, owner gets 0
    const task = await createTaskService({
      projectId,
      requesterId: owner.id,
      title: "Notification verification task",
      assignedTo: memberA.id,
    });
    taskId = task.id;

    // Owner reassigns task to memberB -> memberB gets task_assignment_changed
    await updateTaskService({
      projectId,
      taskId,
      requesterId: owner.id,
      assignedTo: memberB.id,
    });

    // memberB comments -> owner (creator) gets task_comment_added, memberB (author) gets 0
    await createTaskCommentService({
      projectId,
      taskId,
      authorId: memberB.id,
      content: "Working on this now.",
    });

    // memberB submits work -> owner requests changes -> memberB gets task_submission_changes_requested
    const submission = await createTaskSubmissionService(
      projectId,
      taskId,
      memberB.id,
      "Initial draft",
    );
    await requestChangesTaskSubmissionService(
      projectId,
      taskId,
      submission.id,
      owner.id,
      "Add more details",
    );

    // memberB resubmits -> owner approves -> memberB gets task_submission_approved
    await resubmitTaskSubmissionService(
      projectId,
      taskId,
      submission.id,
      memberB.id,
      "Updated draft with details",
    );
    await approveTaskSubmissionService(
      projectId,
      taskId,
      submission.id,
      owner.id,
      "Approved",
    );

    const memberARes = await app.request("/api/v1/notifications", {
      headers: { Cookie: memberA.cookie },
    });
    expect(memberARes.status).toBe(200);
    const memberABody = await memberARes.json();
    expect(memberABody.data.length).toBe(1);
    expect(memberABody.data[0].type).toBe("task_assigned");

    const memberBRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: memberB.cookie },
    });
    expect(memberBRes.status).toBe(200);
    const memberBBody = await memberBRes.json();
    const memberBTypes = memberBBody.data.map((n: { type: string }) => n.type);
    expect(memberBTypes).toContain("task_assignment_changed");
    expect(memberBTypes).toContain("task_submission_changes_requested");
    expect(memberBTypes).toContain("task_submission_approved");
    expect(memberBTypes).not.toContain("task_comment_added");

    const ownerRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: owner.cookie },
    });
    expect(ownerRes.status).toBe(200);
    const ownerBody = await ownerRes.json();
    const ownerTypes = ownerBody.data.map((n: { type: string }) => n.type);
    expect(ownerTypes).toContain("task_comment_added");
    expect(ownerTypes).toContain("task_submission_received");
    expect(ownerBody.data.length).toBe(3);
    const submissionNotification = ownerBody.data.find(
      (n: { type: string; message: string }) =>
        n.type === "task_submission_received",
    );
    expect(submissionNotification?.message).toContain(
      "Notification verification task",
    );
  }, 15000);

  it("enforces recipient authorization and supports read, read-all, unread-count, and delete", async () => {
    const countBeforeRes = await app.request(
      "/api/v1/notifications/unread-count",
      { headers: { Cookie: memberB.cookie } },
    );
    expect(countBeforeRes.status).toBe(200);
    const countBeforeBody = await countBeforeRes.json();
    expect(countBeforeBody.data.unreadCount).toBe(3);

    const listRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: memberB.cookie },
    });
    const listBody = await listRes.json();
    const firstId = listBody.data[0].id as string;

    // memberA cannot mark or delete memberB's notification
    const forbiddenRead = await app.request(
      `/api/v1/notifications/${firstId}/read`,
      {
        method: "PATCH",
        headers: { Cookie: memberA.cookie },
      },
    );
    expect(forbiddenRead.status).toBe(403);

    const forbiddenDelete = await app.request(
      `/api/v1/notifications/${firstId}`,
      {
        method: "DELETE",
        headers: { Cookie: memberA.cookie },
      },
    );
    expect(forbiddenDelete.status).toBe(403);

    // memberB marks one as read
    const readOneRes = await app.request(
      `/api/v1/notifications/${firstId}/read`,
      {
        method: "PATCH",
        headers: { Cookie: memberB.cookie },
      },
    );
    expect(readOneRes.status).toBe(200);

    const countMidRes = await app.request(
      "/api/v1/notifications/unread-count",
      { headers: { Cookie: memberB.cookie } },
    );
    const countMidBody = await countMidRes.json();
    expect(countMidBody.data.unreadCount).toBe(2);

    // memberB marks all as read
    const readAllRes = await app.request("/api/v1/notifications/read-all", {
      method: "PATCH",
      headers: { Cookie: memberB.cookie },
    });
    expect(readAllRes.status).toBe(200);

    const countAfterRes = await app.request(
      "/api/v1/notifications/unread-count",
      { headers: { Cookie: memberB.cookie } },
    );
    const countAfterBody = await countAfterRes.json();
    expect(countAfterBody.data.unreadCount).toBe(0);

    // memberB deletes one notification
    const deleteRes = await app.request(`/api/v1/notifications/${firstId}`, {
      method: "DELETE",
      headers: { Cookie: memberB.cookie },
    });
    expect(deleteRes.status).toBe(200);
  });

  it("clears all notifications for the authenticated user without affecting other users", async () => {
    const unauthClear = await app.request("/api/v1/notifications", {
      method: "DELETE",
    });
    expect(unauthClear.status).toBe(401);

    // Seed notifications for memberA and memberB
    await db.insert(notificationsTable).values([
      {
        recipientId: memberA.id,
        actorId: owner.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        title: "Task 1",
        message: "Assigned 1",
      },
      {
        recipientId: memberA.id,
        actorId: owner.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        title: "Task 2",
        message: "Assigned 2",
      },
      {
        recipientId: memberB.id,
        actorId: owner.id,
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        title: "Keep B",
        message: "Should remain",
      },
    ]);

    const clearRes = await app.request("/api/v1/notifications", {
      method: "DELETE",
      headers: { Cookie: memberA.cookie },
    });
    expect(clearRes.status).toBe(200);
    const clearBody = (await clearRes.json()) as {
      data: { deletedCount: number };
    };
    expect(clearBody.data.deletedCount).toBeGreaterThanOrEqual(2);

    const aListRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: memberA.cookie },
    });
    const aList = (await aListRes.json()) as { data: unknown[] };
    expect(aList.data.length).toBe(0);

    const aUnreadRes = await app.request(
      "/api/v1/notifications/unread-count",
      { headers: { Cookie: memberA.cookie } },
    );
    const aUnread = (await aUnreadRes.json()) as {
      data: { unreadCount: number };
    };
    expect(aUnread.data.unreadCount).toBe(0);

    // memberB notifications remain untouched
    const bListRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: memberB.cookie },
    });
    const bList = (await bListRes.json()) as { data: unknown[] };
    expect(bList.data.length).toBeGreaterThanOrEqual(1);
  });
});
