import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { usersTable } from "../../db/schema/user.schema";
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
  const username = `af_${label}_${suffix}`.slice(0, 45);
  const email = `af_${label}_${suffix}@example.com`;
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
let member: TestUser;
let outsider: TestUser;
let accessibleProjectId: string;
let emptyProjectId: string;
let outsiderProjectId: string;
let taskId: string;

beforeAll(async () => {
  [owner, member, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("member"),
    createVerifiedUser("outsider"),
  ]);

  const [proj1] = await db
    .insert(projectsTable)
    .values({
      title: `Activity Feed Project ${suffix}`,
      description: "Project with task activities",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });
  accessibleProjectId = proj1.id;
  createdProjectIds.push(accessibleProjectId);

  const [proj2] = await db
    .insert(projectsTable)
    .values({
      title: `Empty Activity Project ${suffix}`,
      description: "Project with no activities",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });
  emptyProjectId = proj2.id;
  createdProjectIds.push(emptyProjectId);

  const [proj3] = await db
    .insert(projectsTable)
    .values({
      title: `Outsider Project ${suffix}`,
      description: "Inaccessible to member",
      ownedBy: outsider.id,
    })
    .returning({ id: projectsTable.id });
  outsiderProjectId = proj3.id;
  createdProjectIds.push(outsiderProjectId);

  await db.insert(projectMembersTable).values([
    { projectId: accessibleProjectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: accessibleProjectId, userId: member.id, role: PROJECT_ROLE.MEMBER },
    { projectId: emptyProjectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: outsiderProjectId, userId: outsider.id, role: PROJECT_ROLE.OWNER },
  ]);

  const task = await createTaskService({
    projectId: accessibleProjectId,
    requesterId: owner.id,
    title: "Track activity feed",
    assignedTo: member.id,
  });
  taskId = task.id;

  await updateTaskService({
    projectId: accessibleProjectId,
    taskId,
    requesterId: owner.id,
    status: "in_progress",
  });

  await createTaskService({
    projectId: outsiderProjectId,
    requesterId: outsider.id,
    title: "Private outsider task",
  });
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

describe("Project & Dashboard Activity Feeds", () => {
  it("allows project members to retrieve project activity ordered newest first, and returns empty array for empty projects", async () => {
    const res = await app.request(
      `/api/v1/projects/${accessibleProjectId}/activity`,
      { headers: { Cookie: member.cookie } },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(2);
    expect(body.data[0].eventType).toBe("status_changed");
    expect(body.data[1].eventType).toBe("task_created");
    expect(body.data[0].project.id).toBe(accessibleProjectId);
    expect(body.data[0].task.id).toBe(taskId);
    expect(body.data[0].actor.id).toBe(owner.id);

    const emptyRes = await app.request(
      `/api/v1/projects/${emptyProjectId}/activity`,
      { headers: { Cookie: owner.cookie } },
    );
    expect(emptyRes.status).toBe(200);
    const emptyBody = await emptyRes.json();
    expect(emptyBody.data).toEqual([]);
  });

  it("rejects non-members from accessing project activity", async () => {
    const res = await app.request(
      `/api/v1/projects/${accessibleProjectId}/activity`,
      { headers: { Cookie: outsider.cookie } },
    );
    expect(res.status).toBe(403);
  });

  it("returns dashboard activity scoped strictly to accessible projects and preserves task-level activity", async () => {
    const dashRes = await app.request("/api/v1/dashboard/recent-activity", {
      headers: { Cookie: member.cookie },
    });
    expect(dashRes.status).toBe(200);
    const dashBody = await dashRes.json();
    expect(dashBody.data.length).toBe(2);
    expect(
      dashBody.data.every(
        (item: { project: { id: string } }) =>
          item.project.id === accessibleProjectId,
      ),
    ).toBe(true);

    const overviewRes = await app.request("/api/v1/dashboard", {
      headers: { Cookie: member.cookie },
    });
    expect(overviewRes.status).toBe(200);
    const overviewBody = await overviewRes.json();
    expect(Array.isArray(overviewBody.data.recentActivity)).toBe(true);
    expect(overviewBody.data.recentActivity.length).toBe(2);

    const taskRes = await app.request(
      `/api/v1/projects/${accessibleProjectId}/tasks/${taskId}/activity`,
      { headers: { Cookie: member.cookie } },
    );
    expect(taskRes.status).toBe(200);
    const taskBody = await taskRes.json();
    expect(taskBody.data.length).toBe(2);
  });
});
