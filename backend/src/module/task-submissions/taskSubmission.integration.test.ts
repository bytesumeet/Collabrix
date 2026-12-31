import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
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
  const username = `ts_${label}_${suffix}`.slice(0, 45);
  const email = `ts_${label}_${suffix}@example.com`;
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
let admin: TestUser;
let assignee: TestUser;
let otherMember: TestUser;
let outsider: TestUser;
let projectId: string;
let taskId: string;
let submissionId: string;

beforeAll(async () => {
  [owner, admin, assignee, otherMember, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("admin"),
    createVerifiedUser("assignee"),
    createVerifiedUser("other"),
    createVerifiedUser("outsider"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: `Task Submission Test ${suffix}`,
      description: "Integration test project",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: admin.id, role: PROJECT_ROLE.ADMIN },
    { projectId, userId: assignee.id, role: PROJECT_ROLE.MEMBER },
    { projectId, userId: otherMember.id, role: PROJECT_ROLE.MEMBER },
  ]);

  const [task] = await db
    .insert(tasksTable)
    .values({
      projectId,
      title: "Build task submission flow",
      description: "Implement text-only submission and review",
      assignedTo: assignee.id,
      createdBy: owner.id,
    })
    .returning({ id: tasksTable.id });

  taskId = task.id;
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

describe("Task Submissions API", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
    );
    expect(res.status).toBe(401);
  });

  it("rejects non-project members from viewing or submitting", async () => {
    const listRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      { headers: { Cookie: outsider.cookie } },
    );
    expect(listRes.status).toBe(403);

    const createRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: outsider.cookie,
        },
        body: JSON.stringify({ description: "Outsider work" }),
      },
    );
    expect(createRes.status).toBe(403);
  });

  it("rejects project member who is not the task assignee", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: otherMember.cookie,
        },
        body: JSON.stringify({ description: "Not assigned to me" }),
      },
    );
    expect(res.status).toBe(403);
  });

  it("allows the assigned user to submit work and updates project lastActivityAt", async () => {
    const [beforeProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({
          description: "Completed the initial text-only implementation.",
        }),
      },
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.reviewStatus).toBe("pending_review");
    expect(body.data.submitter.id).toBe(assignee.id);
    expect(body.data.reviewer).toBeNull();
    submissionId = body.data.id;

    const [afterProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    expect(afterProject.lastActivityAt.getTime()).toBeGreaterThanOrEqual(
      beforeProject.lastActivityAt.getTime(),
    );
  });

  it("prevents creating another submission while one is pending_review", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ description: "Duplicate pending submission" }),
      },
    );
    expect(res.status).toBe(409);
  });

  it("lists submissions and fetches single submission for project members", async () => {
    const listRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      { headers: { Cookie: otherMember.cookie } },
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(Array.isArray(listBody.data)).toBe(true);
    expect(listBody.data.length).toBe(1);
    expect(listBody.data[0].id).toBe(submissionId);

    const singleRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}`,
      { headers: { Cookie: otherMember.cookie } },
    );
    expect(singleRes.status).toBe(200);
    const singleBody = await singleRes.json();
    expect(singleBody.data.id).toBe(submissionId);
  });

  it("prevents regular members from approving or requesting changes", async () => {
    const approveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/approve`,
      {
        method: "PATCH",
        headers: { Cookie: otherMember.cookie },
      },
    );
    expect(approveRes.status).toBe(403);

    const changesRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/request-changes`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ feedback: "Self review" }),
      },
    );
    expect(changesRes.status).toBe(403);
  });

  it("allows project admin to request changes with written feedback", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/request-changes`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: admin.cookie,
        },
        body: JSON.stringify({
          feedback: "Please include edge-case handling notes.",
        }),
      },
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.reviewStatus).toBe("changes_requested");
    expect(body.data.reviewFeedback).toBe(
      "Please include edge-case handling notes.",
    );
    expect(body.data.reviewer.id).toBe(admin.id);
    expect(body.data.reviewer.username).toBe(admin.username);
    expect(body.data.reviewer.role).toBe(PROJECT_ROLE.ADMIN);
    expect(body.data.reviewedAt).toBeTruthy();
  });

  it("prevents approving a submission that is in changes_requested state", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/approve`,
      {
        method: "PATCH",
        headers: { Cookie: owner.cookie },
      },
    );
    expect(res.status).toBe(409);
  });

  it("allows the submitter to resubmit when changes are requested", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/resubmit`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({
          description: "Updated implementation with edge-case handling notes.",
        }),
      },
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.reviewStatus).toBe("pending_review");
    expect(body.data.reviewFeedback).toBeNull();
    expect(body.data.reviewer).toBeNull();
    expect(body.data.reviewedAt).toBeNull();
  });

  it("allows project owner to approve a pending submission and prevents further transitions", async () => {
    const approveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/approve`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ feedback: "Looks great!" }),
      },
    );

    expect(approveRes.status).toBe(200);
    const approveBody = await approveRes.json();
    expect(approveBody.data.reviewStatus).toBe("approved");
    expect(approveBody.data.reviewer.id).toBe(owner.id);
    expect(approveBody.data.reviewer.username).toBe(owner.username);
    expect(approveBody.data.reviewer.role).toBe(PROJECT_ROLE.OWNER);
    expect(approveBody.data.reviewFeedback).toBe("Looks great!");

    const resubmitRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/resubmit`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ description: "Try resubmitting approved" }),
      },
    );
    expect(resubmitRes.status).toBe(409);
  });

  it("restricts review of admin-assigned task submissions to project owner only", async () => {
    const [adminTask] = await db
      .insert(tasksTable)
      .values({
        projectId,
        title: "Admin-assigned task",
        description: "Only owner can review",
        assignedTo: admin.id,
        createdBy: owner.id,
      })
      .returning({ id: tasksTable.id });

    const submitRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${adminTask.id}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: admin.cookie,
        },
        body: JSON.stringify({ description: "Admin work submission" }),
      },
    );
    expect(submitRes.status).toBe(201);
    const submitBody = await submitRes.json();
    const adminSubmissionId = submitBody.data.id as string;

    const adminApproveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${adminTask.id}/submissions/${adminSubmissionId}/approve`,
      {
        method: "PATCH",
        headers: { Cookie: admin.cookie },
      },
    );
    expect(adminApproveRes.status).toBe(403);

    const adminChangesRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${adminTask.id}/submissions/${adminSubmissionId}/request-changes`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: admin.cookie,
        },
        body: JSON.stringify({ feedback: "Self changes" }),
      },
    );
    expect(adminChangesRes.status).toBe(403);

    const ownerApproveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${adminTask.id}/submissions/${adminSubmissionId}/approve`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ feedback: "Owner approved" }),
      },
    );
    expect(ownerApproveRes.status).toBe(200);
  });

  it("prevents project owner from reviewing their own submission", async () => {
    const [ownerTask] = await db
      .insert(tasksTable)
      .values({
        projectId,
        title: "Owner-assigned task",
        description: "Owner must not self-review",
        assignedTo: owner.id,
        createdBy: owner.id,
      })
      .returning({ id: tasksTable.id });

    const submitRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${ownerTask.id}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ description: "Owner work submission" }),
      },
    );
    expect(submitRes.status).toBe(201);
    const submitBody = await submitRes.json();
    const ownerSubmissionId = submitBody.data.id as string;

    const ownerApproveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${ownerTask.id}/submissions/${ownerSubmissionId}/approve`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ feedback: "Self approve" }),
      },
    );
    expect(ownerApproveRes.status).toBe(403);

    const ownerChangesRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${ownerTask.id}/submissions/${ownerSubmissionId}/request-changes`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ feedback: "Self request changes" }),
      },
    );
    expect(ownerChangesRes.status).toBe(403);
  });

  it("enforces single active submission per task under concurrent requests", async () => {
    const [concurrentTask] = await db
      .insert(tasksTable)
      .values({
        title: `Concurrent Submission Task ${suffix}`,
        projectId,
        assignedTo: assignee.id,
        createdBy: owner.id,
        status: "in_progress",
      })
      .returning({ id: tasksTable.id });

    const [res1, res2] = await Promise.all([
      app.request(
        `/api/v1/projects/${projectId}/tasks/${concurrentTask.id}/submissions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: assignee.cookie,
          },
          body: JSON.stringify({ description: "Concurrent attempt 1" }),
        },
      ),
      app.request(
        `/api/v1/projects/${projectId}/tasks/${concurrentTask.id}/submissions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: assignee.cookie,
          },
          body: JSON.stringify({ description: "Concurrent attempt 2" }),
        },
      ),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });
});
