import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { usersTable } from "../../db/schema/user.schema";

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
  const username = `tc_${label}_${suffix}`.slice(0, 45);
  const email = `tc_${label}_${suffix}@example.com`;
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
      username: user.username,
      email: user.email,
      isEmailVerified: true,
      tokenVersion: 0,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    JWT_ACCESS_TOKEN_SECRET,
    "HS256",
  );

  return {
    ...user,
    cookie: `accessToken=${token}`,
  };
}

function authedRequest(
  path: string,
  cookie: string,
  init: RequestInit = {},
) {
  return app.request(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
      ...init.headers,
    },
  });
}

describe("Task Comments & Activity Timeline Integration", () => {
  let owner: TestUser;
  let admin: TestUser;
  let memberA: TestUser;
  let memberB: TestUser;
  let projectId: string;
  let otherProjectId: string;
  let taskId: string;
  let memberACommentId: string;
  let memberBCommentId: string;

  beforeAll(async () => {
    [owner, admin, memberA, memberB] = await Promise.all([
      createVerifiedUser("owner"),
      createVerifiedUser("admin"),
      createVerifiedUser("mema"),
      createVerifiedUser("memb"),
    ]);

    const p1Res = await authedRequest("/api/v1/projects", owner.cookie, {
      method: "POST",
      body: JSON.stringify({ title: `Collab Project ${suffix}` }),
    });
    expect(p1Res.status).toBe(201);
    const p1Body = (await p1Res.json()) as { data: { id: string } };
    projectId = p1Body.data.id;
    createdProjectIds.push(projectId);

    const p2Res = await authedRequest("/api/v1/projects", owner.cookie, {
      method: "POST",
      body: JSON.stringify({ title: `Other Project ${suffix}` }),
    });
    expect(p2Res.status).toBe(201);
    const p2Body = (await p2Res.json()) as { data: { id: string } };
    otherProjectId = p2Body.data.id;
    createdProjectIds.push(otherProjectId);

    await db.insert(projectMembersTable).values([
      { projectId, userId: admin.id, role: PROJECT_ROLE.ADMIN },
      { projectId, userId: memberA.id, role: PROJECT_ROLE.MEMBER },
      { projectId, userId: memberB.id, role: PROJECT_ROLE.MEMBER },
    ]);

    const taskRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          title: "Initial Collaboration Task",
          priority: "medium",
        }),
      },
    );
    expect(taskRes.status).toBe(201);
    const taskBody = (await taskRes.json()) as { data: { id: string } };
    taskId = taskBody.data.id;
  });

  afterAll(async () => {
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

  it("validates comment content and creates/lists comments in chronological order with safe author fields", async () => {
    const emptyRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      memberA.cookie,
      {
        method: "POST",
        body: JSON.stringify({ content: "   " }),
      },
    );
    expect(emptyRes.status).toBe(400);

    const [beforeProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    await new Promise((r) => setTimeout(r, 25));

    const c1Res = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      memberA.cookie,
      {
        method: "POST",
        body: JSON.stringify({ content: "  First comment from member A  " }),
      },
    );
    expect(c1Res.status).toBe(201);
    const c1Body = (await c1Res.json()) as {
      data: {
        id: string;
        content: string;
        isEdited: boolean;
        author: { id: string; username: string; password?: string };
      };
    };
    expect(c1Body.data.content).toBe("First comment from member A");
    expect(c1Body.data.isEdited).toBe(false);
    expect(c1Body.data.author.username).toBe(memberA.username);
    expect(c1Body.data.author.password).toBeUndefined();
    memberACommentId = c1Body.data.id;

    const [afterProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    expect(afterProject.lastActivityAt.getTime()).toBeGreaterThan(
      beforeProject.lastActivityAt.getTime(),
    );

    const c2Res = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      memberB.cookie,
      {
        method: "POST",
        body: JSON.stringify({ content: "Second comment from member B" }),
      },
    );
    expect(c2Res.status).toBe(201);
    const c2Body = (await c2Res.json()) as { data: { id: string } };
    memberBCommentId = c2Body.data.id;

    const listRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments`,
      memberA.cookie,
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      data: Array<{ id: string; content: string }>;
    };
    expect(listBody.data.map((c) => c.id)).toEqual([
      memberACommentId,
      memberBCommentId,
    ]);
  });

  it("prevents cross-project comment access", async () => {
    const crossRes = await authedRequest(
      `/api/v1/projects/${otherProjectId}/tasks/${taskId}/comments`,
      owner.cookie,
    );
    expect(crossRes.status).toBe(404);
  });

  it("allows editing only by comment author and sets isEdited", async () => {
    const otherEditRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${memberACommentId}`,
      owner.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({ content: "Owner trying to edit" }),
      },
    );
    expect(otherEditRes.status).toBe(403);

    const authorEditRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${memberACommentId}`,
      memberA.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({ content: "Updated comment by author" }),
      },
    );
    expect(authorEditRes.status).toBe(200);
    const editBody = (await authorEditRes.json()) as {
      data: { content: string; isEdited: boolean };
    };
    expect(editBody.data.content).toBe("Updated comment by author");
    expect(editBody.data.isEdited).toBe(true);
  });

  it("enforces comment deletion permissions for author, owner/admin, and other members", async () => {
    const unauthorizedDelRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${memberBCommentId}`,
      memberA.cookie,
      { method: "DELETE" },
    );
    expect(unauthorizedDelRes.status).toBe(403);

    // Author deletes own comment
    const authorDelRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${memberACommentId}`,
      memberA.cookie,
      { method: "DELETE" },
    );
    expect(authorDelRes.status).toBe(200);

    // Admin deletes memberB's comment
    const adminDelRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/comments/${memberBCommentId}`,
      admin.cookie,
      { method: "DELETE" },
    );
    expect(adminDelRes.status).toBe(200);
  });

  it("records task creation, field updates, and status transitions in chronological activity timeline", async () => {
    // 1. status_changed: todo -> in_progress + priority_changed: medium -> high
    const u1Res = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      admin.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({
          status: "in_progress",
          priority: "high",
          assignedTo: memberA.id,
          title: "Updated Collaboration Task",
        }),
      },
    );
    expect(u1Res.status).toBe(200);

    // Submit and approve work so completion is permitted
    const subRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      memberA.cookie,
      {
        method: "POST",
        body: JSON.stringify({ description: "Completed task deliverable" }),
      },
    );
    expect(subRes.status).toBe(201);
    const subBody = (await subRes.json()) as { data: { id: string } };

    const approveRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${subBody.data.id}/approve`,
      owner.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({ feedback: "Approved" }),
      },
    );
    expect(approveRes.status).toBe(200);

    // 2. task_completed: in_progress -> completed
    const u2Res = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      owner.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(u2Res.status).toBe(200);

    // 3. task_reopened: completed -> todo
    const u3Res = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      owner.cookie,
      {
        method: "PATCH",
        body: JSON.stringify({ status: "todo" }),
      },
    );
    expect(u3Res.status).toBe(200);

    const activityRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks/${taskId}/activity`,
      memberA.cookie,
    );
    expect(activityRes.status).toBe(200);
    const activityBody = (await activityRes.json()) as {
      data: Array<{
        eventType: string;
        metadata: Record<string, unknown> | null;
        actor: { id: string; username: string };
      }>;
    };

    const eventTypes = activityBody.data.map((e) => e.eventType);
    expect(eventTypes[0]).toBe("task_created");
    expect(new Set(eventTypes.slice(1, 5))).toEqual(
      new Set([
        "status_changed",
        "priority_changed",
        "assignee_changed",
        "task_updated",
      ]),
    );
    expect(eventTypes.slice(5)).toEqual([
      "submission_created",
      "submission_approved",
      "task_completed",
      "task_reopened",
    ]);

    expect(activityBody.data[0].actor.username).toBe(owner.username);
    const firstStatusChange = activityBody.data.find(
      (e) => e.eventType === "status_changed",
    );
    expect(firstStatusChange?.metadata).toEqual({
      from: "todo",
      to: "in_progress",
    });
    expect(activityBody.data[7].metadata).toEqual({
      from: "in_progress",
      to: "completed",
    });
    expect(activityBody.data[8].metadata).toEqual({
      from: "completed",
      to: "todo",
    });
  }, 15000);
});
