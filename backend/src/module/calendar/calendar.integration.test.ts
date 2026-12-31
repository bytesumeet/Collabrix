import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE, TASK_PRIORITY, TASK_STATUS } from "../../constants";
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
  const username = `cal_${label}_${suffix}`.slice(0, 45);
  const email = `cal_${label}_${suffix}@example.com`;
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

let userA: TestUser;
let userB: TestUser;
let emptyUser: TestUser;
let project1Id: string;
let project2Id: string;
let privateProjectId: string;

beforeAll(async () => {
  [userA, userB, emptyUser] = await Promise.all([
    createVerifiedUser("a"),
    createVerifiedUser("b"),
    createVerifiedUser("empty"),
  ]);

  const [p1, p2, pPriv] = await db
    .insert(projectsTable)
    .values([
      {
        title: `Cal Project 1 ${suffix}`,
        ownedBy: userA.id,
        dueDate: "2027-02-20",
      },
      {
        title: `Cal Project 2 ${suffix}`,
        ownedBy: userB.id,
      },
      {
        title: `Private Project ${suffix}`,
        ownedBy: userB.id,
        dueDate: "2027-02-15",
      },
    ])
    .returning({ id: projectsTable.id });

  project1Id = p1.id;
  project2Id = p2.id;
  privateProjectId = pPriv.id;
  createdProjectIds.push(project1Id, project2Id, privateProjectId);

  await db.insert(projectMembersTable).values([
    { projectId: project1Id, userId: userA.id, role: PROJECT_ROLE.OWNER },
    { projectId: project2Id, userId: userB.id, role: PROJECT_ROLE.OWNER },
    { projectId: project2Id, userId: userA.id, role: PROJECT_ROLE.MEMBER },
    {
      projectId: privateProjectId,
      userId: userB.id,
      role: PROJECT_ROLE.OWNER,
    },
  ]);

  await db.insert(tasksTable).values([
    {
      projectId: project1Id,
      title: "Dated Task 1",
      status: TASK_STATUS.TODO,
      priority: TASK_PRIORITY.HIGH,
      assignedTo: userA.id,
      createdBy: userA.id,
      dueDate: new Date("2027-02-10T00:00:00.000Z"),
    },
    {
      projectId: project1Id,
      title: "Undated Task",
      status: TASK_STATUS.TODO,
      priority: TASK_PRIORITY.LOW,
      createdBy: userA.id,
      dueDate: null,
    },
    {
      projectId: project2Id,
      title: "Dated Task 2",
      status: TASK_STATUS.IN_PROGRESS,
      priority: TASK_PRIORITY.MEDIUM,
      assignedTo: userB.id,
      createdBy: userB.id,
      dueDate: new Date("2027-02-18T00:00:00.000Z"),
    },
    {
      projectId: privateProjectId,
      title: "Secret Private Task",
      status: TASK_STATUS.TODO,
      priority: TASK_PRIORITY.HIGH,
      assignedTo: userB.id,
      createdBy: userB.id,
      dueDate: new Date("2027-02-12T00:00:00.000Z"),
    },
  ]);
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

describe("GET /api/v1/calendar", () => {
  it("rejects unauthenticated and invalid date range requests", async () => {
    const unauth = await app.request("/api/v1/calendar");
    expect(unauth.status).toBe(401);

    const badRange = await app.request("/api/v1/calendar?from=not-a-date", {
      headers: { Cookie: userA.cookie },
    });
    expect(badRange.status).toBe(400);
  });

  it("returns empty arrays for users with no projects", async () => {
    const res = await app.request("/api/v1/calendar", {
      headers: { Cookie: emptyUser.cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: { projects: unknown[]; tasks: unknown[] };
    };
    expect(body.data.projects).toEqual([]);
    expect(body.data.tasks).toEqual([]);
  });

  it("returns only accessible projects and dated tasks, supporting date-range filtering", async () => {
    const res = await app.request("/api/v1/calendar", {
      headers: { Cookie: userA.cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: {
        projects: Array<{ id: string; title: string }>;
        tasks: Array<{
          id: string;
          projectId: string;
          title: string;
          assigneeUsername: string | null;
        }>;
      };
    };

    const projectIds = body.data.projects.map((p) => p.id);
    expect(projectIds).toContain(project1Id);
    expect(projectIds).toContain(project2Id);
    expect(projectIds).not.toContain(privateProjectId);

    const taskTitles = body.data.tasks.map((t) => t.title);
    expect(taskTitles).toEqual(["Dated Task 1", "Dated Task 2"]);
    expect(body.data.tasks[0].assigneeUsername).toBe(userA.username);
    expect(body.data.tasks[1].assigneeUsername).toBe(userB.username);

    // Date-range filter
    const rangedRes = await app.request(
      "/api/v1/calendar?from=2027-02-15&to=2027-02-20",
      { headers: { Cookie: userA.cookie } },
    );
    expect(rangedRes.status).toBe(200);
    const rangedBody = (await rangedRes.json()) as typeof body;
    expect(rangedBody.data.tasks.map((t) => t.title)).toEqual([
      "Dated Task 2",
    ]);
  });
});
