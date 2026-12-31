import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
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
let projectId: string;
let taskId: string;
let submissionId: string;

beforeAll(async () => {
  [owner, admin, assignee, otherMember] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("admin"),
    createVerifiedUser("assignee"),
    createVerifiedUser("other"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: `Completion Enforcement ${suffix}`,
      description: "Test mandatory submission before completion",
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
      title: "Enforce submission before completion",
      description: "Task requiring approved submission",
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

describe("Enforce Work Submission Before Task Completion", () => {
  it("rejects completion without a submission for owner, admin, and assigned member (both quick and generic update)", async () => {
    for (const actor of [owner, admin, assignee]) {
      const quickRes = await app.request(
        `/api/v1/projects/${projectId}/tasks/${taskId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: actor.cookie,
          },
          body: JSON.stringify({ status: "completed" }),
        },
      );
      expect(quickRes.status).toBe(400);
      const quickBody = await quickRes.json();
      expect(quickBody.message).toContain("approved");
    }

    const genericRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({
          title: "Updated title",
          status: "completed",
        }),
      },
    );
    expect(genericRes.status).toBe(400);
  });

  it("prevents unauthorized member from changing another member's task status", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: otherMember.cookie,
        },
        body: JSON.stringify({ status: "in_progress" }),
      },
    );
    expect(res.status).toBe(403);
  });

  it("rejects completion when submission is pending_review or changes_requested, and allows after approval", async () => {
    // 1. Assignee submits work -> pending_review
    const submitRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ description: "First draft of work" }),
      },
    );
    expect(submitRes.status).toBe(201);
    const submitBody = await submitRes.json();
    submissionId = submitBody.data.id;

    // Pending submission -> rejected
    const pendingCompleteRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(pendingCompleteRes.status).toBe(400);

    // 2. Admin requests changes -> changes_requested
    const changesRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/request-changes`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: admin.cookie,
        },
        body: JSON.stringify({ feedback: "Needs test notes" }),
      },
    );
    expect(changesRes.status).toBe(200);

    // Changes requested -> rejected
    const changesCompleteRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: admin.cookie,
        },
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(changesCompleteRes.status).toBe(400);

    // 3. Assignee resubmits -> back to pending_review -> still rejected
    const resubmitRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/resubmit`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ description: "Updated with test notes" }),
      },
    );
    expect(resubmitRes.status).toBe(200);

    const resubmittedCompleteRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(resubmittedCompleteRes.status).toBe(400);

    // 4. Owner approves -> task stays non-completed until explicitly completed
    const approveRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}/submissions/${submissionId}/approve`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ feedback: "Approved" }),
      },
    );
    expect(approveRes.status).toBe(200);

    // 5. Assigned member can now complete the task
    const completeRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: assignee.cookie,
        },
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(completeRes.status).toBe(200);
    const completeBody = await completeRes.json();
    expect(completeBody.data.status).toBe("completed");

    // 6. Reopen and complete again
    const reopenRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ status: "in_progress" }),
      },
    );
    expect(reopenRes.status).toBe(200);

    const recompleteRes = await app.request(
      `/api/v1/projects/${projectId}/tasks/${taskId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ status: "completed" }),
      },
    );
    expect(recompleteRes.status).toBe(200);
  }, 15000);

  it("rejects task creation and update when task dueDate is after project dueDate", async () => {
    const projectRes = await app.request("/api/v1/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: owner.cookie,
      },
      body: JSON.stringify({
        title: `Deadline Bounded Project ${suffix}`,
        dueDate: "2027-01-10",
      }),
    });
    expect(projectRes.status).toBe(201);
    const projectBody = await projectRes.json();
    const boundedProjectId = projectBody.data.id as string;
    createdProjectIds.push(boundedProjectId);

    // Create task with dueDate after project deadline -> 400
    const badCreateRes = await app.request(
      `/api/v1/projects/${boundedProjectId}/tasks`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({
          title: "Late Task",
          dueDate: "2027-01-15",
        }),
      },
    );
    expect(badCreateRes.status).toBe(400);

    // Create task on same day as project deadline -> 201
    const okCreateRes = await app.request(
      `/api/v1/projects/${boundedProjectId}/tasks`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({
          title: "On-time Task",
          dueDate: "2027-01-10",
        }),
      },
    );
    expect(okCreateRes.status).toBe(201);
    const okTask = (await okCreateRes.json()) as { data: { id: string } };

    // Update task dueDate past project deadline -> 400
    const badUpdateRes = await app.request(
      `/api/v1/projects/${boundedProjectId}/tasks/${okTask.data.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ dueDate: "2027-01-12" }),
      },
    );
    expect(badUpdateRes.status).toBe(400);

    // Create task with dueDate in the past -> 400
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const pastCreateRes = await app.request(
      `/api/v1/projects/${boundedProjectId}/tasks`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({
          title: "Past Due Task",
          dueDate: yesterday,
        }),
      },
    );
    expect(pastCreateRes.status).toBe(400);

    // Update task dueDate to the past -> 400
    const pastUpdateRes = await app.request(
      `/api/v1/projects/${boundedProjectId}/tasks/${okTask.data.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ dueDate: yesterday }),
      },
    );
    expect(pastUpdateRes.status).toBe(400);
  }, 15000);
});
