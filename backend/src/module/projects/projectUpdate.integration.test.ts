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
  const username = `pu_${label}_${suffix}`.slice(0, 45);
  const email = `pu_${label}_${suffix}@example.com`;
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
let member: TestUser;
let outsider: TestUser;
let projectId: string;

beforeAll(async () => {
  [owner, admin, member, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("admin"),
    createVerifiedUser("member"),
    createVerifiedUser("outsider"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: `Original Project ${suffix}`,
      description: "Initial description",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: admin.id, role: PROJECT_ROLE.ADMIN },
    { projectId, userId: member.id, role: PROJECT_ROLE.MEMBER },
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

describe("PATCH /api/v1/projects/:projectId", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Nope" }),
    });
    expect(res.status).toBe(401);
  });

  it("rejects non-members and ordinary members", async () => {
    const outsiderRes = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: outsider.cookie,
      },
      body: JSON.stringify({ title: "Outsider edit" }),
    });
    expect(outsiderRes.status).toBe(403);

    const memberRes = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: member.cookie,
      },
      body: JSON.stringify({ title: "Member edit" }),
    });
    expect(memberRes.status).toBe(403);
  });

  it("rejects empty update payloads", async () => {
    const res = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: owner.cookie,
      },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });

  it("allows project admin to update project details and updates lastActivityAt", async () => {
    const [before] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    const res = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: admin.cookie,
      },
      body: JSON.stringify({
        title: `Admin Updated ${suffix}`,
        description: "Updated by admin",
        status: "on_hold",
        dueDate: "2027-02-15",
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.title).toBe(`Admin Updated ${suffix}`);
    expect(body.data.description).toBe("Updated by admin");
    expect(body.data.status).toBe("on_hold");
    expect(body.data.dueDate).toBe("2027-02-15");
    expect(body.data.ownedBy).toBe(owner.id);

    const [after] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    expect(after.lastActivityAt.getTime()).toBeGreaterThanOrEqual(
      before.lastActivityAt.getTime(),
    );
  });

  it("allows project owner to update and clear nullable fields without altering protected fields", async () => {
    const res = await app.request(`/api/v1/projects/${projectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: owner.cookie,
      },
      body: JSON.stringify({
        title: `Owner Final ${suffix}`,
        description: null,
        status: "completed",
        dueDate: null,
        ownedBy: outsider.id,
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.title).toBe(`Owner Final ${suffix}`);
    expect(body.data.description).toBeNull();
    expect(body.data.status).toBe("completed");
    expect(body.data.dueDate).toBeNull();
    expect(body.data.ownedBy).toBe(owner.id);
  });
});
