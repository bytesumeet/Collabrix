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
import { createTaskService } from "../tasks/task.service";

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
  const username = `sr_${label}_${suffix}`.slice(0, 45);
  const email = `sr_${label}_${suffix}@example.com`;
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
let teammate: TestUser;
let outsider: TestUser;
let sharedProjectOneId: string;
let sharedProjectTwoId: string;
let privateProjectId: string;

beforeAll(async () => {
  [owner, teammate, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("teammate"),
    createVerifiedUser("outsider"),
  ]);

  const [proj1] = await db
    .insert(projectsTable)
    .values({
      title: `Apollo Launch ${suffix}`,
      description: "Frontend workspace search rollout",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });
  sharedProjectOneId = proj1.id;
  createdProjectIds.push(sharedProjectOneId);

  const [proj2] = await db
    .insert(projectsTable)
    .values({
      title: `Apollo Mobile ${suffix}`,
      description: "Mobile companion app",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });
  sharedProjectTwoId = proj2.id;
  createdProjectIds.push(sharedProjectTwoId);

  const [proj3] = await db
    .insert(projectsTable)
    .values({
      title: `Apollo Secret ${suffix}`,
      description: "Outsider only project",
      ownedBy: outsider.id,
    })
    .returning({ id: projectsTable.id });
  privateProjectId = proj3.id;
  createdProjectIds.push(privateProjectId);

  await db.insert(projectMembersTable).values([
    { projectId: sharedProjectOneId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: sharedProjectOneId, userId: teammate.id, role: PROJECT_ROLE.MEMBER },
    { projectId: sharedProjectTwoId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: sharedProjectTwoId, userId: teammate.id, role: PROJECT_ROLE.MEMBER },
    { projectId: privateProjectId, userId: outsider.id, role: PROJECT_ROLE.OWNER },
  ]);

  await createTaskService({
    projectId: sharedProjectOneId,
    requesterId: owner.id,
    title: `Build Apollo palette ${suffix}`,
    description: "Keyboard shortcut navigation",
    assignedTo: teammate.id,
  });

  await createTaskService({
    projectId: privateProjectId,
    requesterId: outsider.id,
    title: `Secret Apollo task ${suffix}`,
    description: "Must never leak",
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

describe("GET /api/v1/search", () => {
  it("rejects unauthenticated and empty/whitespace queries", async () => {
    const unauthRes = await app.request("/api/v1/search?q=Apollo");
    expect(unauthRes.status).toBe(401);

    const emptyRes = await app.request("/api/v1/search?q=%20%20", {
      headers: { Cookie: teammate.cookie },
    });
    expect(emptyRes.status).toBe(400);
  });

  it("returns only accessible projects and tasks matching the query", async () => {
    const res = await app.request(
      `/api/v1/search?q=${encodeURIComponent(`Apollo`)}`,
      { headers: { Cookie: teammate.cookie } },
    );
    expect(res.status).toBe(200);
    const body = await res.json();

    const projectIds = body.data.projects.map((p: { id: string }) => p.id);
    expect(projectIds).toContain(sharedProjectOneId);
    expect(projectIds).toContain(sharedProjectTwoId);
    expect(projectIds).not.toContain(privateProjectId);

    const taskTitles = body.data.tasks.map((t: { title: string }) => t.title);
    expect(taskTitles).toContain(`Build Apollo palette ${suffix}`);
    expect(taskTitles).not.toContain(`Secret Apollo task ${suffix}`);
  });

  it("searches accessible project members without duplicates and hides inaccessible users", async () => {
    const res = await app.request(
      `/api/v1/search?q=${encodeURIComponent(suffix)}`,
      { headers: { Cookie: teammate.cookie } },
    );
    expect(res.status).toBe(200);
    const body = await res.json();

    const memberIds = body.data.members.map(
      (m: { userId: string }) => m.userId,
    );
    expect(memberIds).toContain(owner.id);
    expect(memberIds).toContain(teammate.id);
    expect(memberIds).not.toContain(outsider.id);
    expect(memberIds.filter((id: string) => id === owner.id).length).toBe(1);
  });
});
