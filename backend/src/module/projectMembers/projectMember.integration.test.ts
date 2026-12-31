import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { and, desc, eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { NOTIFICATION_TYPE, PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { notificationsTable } from "../../db/schema/notification.schema";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { usersTable } from "../../db/schema/user.schema";
import { realtimeHub } from "../realtime/realtime.hub";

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
  const username = `pm_${label}_${suffix}`.slice(0, 45);
  const email = `pm_${label}_${suffix}@example.com`;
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
let secondAdmin: TestUser;
let member: TestUser;
let removableMember: TestUser;
let outsider: TestUser;
let projectId: string;
const projectTitle = `Member Mgmt Project ${suffix}`;

beforeAll(async () => {
  [owner, admin, secondAdmin, member, removableMember, outsider] =
    await Promise.all([
      createVerifiedUser("owner"),
      createVerifiedUser("admin"),
      createVerifiedUser("admin2"),
      createVerifiedUser("member"),
      createVerifiedUser("rem"),
      createVerifiedUser("out"),
    ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: projectTitle,
      description: "Project for member management integration tests",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: admin.id, role: PROJECT_ROLE.ADMIN },
    { projectId, userId: secondAdmin.id, role: PROJECT_ROLE.ADMIN },
    { projectId, userId: member.id, role: PROJECT_ROLE.MEMBER },
    { projectId, userId: removableMember.id, role: PROJECT_ROLE.MEMBER },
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

describe("Project Members management API", () => {
  it("rejects unauthenticated role change and removal requests", async () => {
    const roleRes = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: PROJECT_ROLE.ADMIN }),
      },
    );
    expect(roleRes.status).toBe(401);

    const removeRes = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}`,
      { method: "DELETE" },
    );
    expect(removeRes.status).toBe(401);
  });

  it("rejects role changes from non-owners (admin, member, outsider)", async () => {
    for (const actor of [admin, member, outsider]) {
      const res = await app.request(
        `/api/v1/projects/${projectId}/members/${member.id}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: actor.cookie,
          },
          body: JSON.stringify({ role: PROJECT_ROLE.ADMIN }),
        },
      );
      expect(res.status).toBe(403);
    }
  });

  it("rejects promoting a member to project_owner or owner changing own role", async () => {
    const promoteOwnerRes = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.OWNER }),
      },
    );
    expect(promoteOwnerRes.status).toBe(400);

    const selfChangeRes = await app.request(
      `/api/v1/projects/${projectId}/members/${owner.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.ADMIN }),
      },
    );
    expect(selfChangeRes.status).toBe(400);
  });

  it("allows project owner to promote member to admin and creates a notification", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.ADMIN }),
      },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: { role: string; userId: string };
    };
    expect(body.data.userId).toBe(member.id);
    expect(body.data.role).toBe(PROJECT_ROLE.ADMIN);

    const [notification] = await db
      .select()
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.recipientId, member.id),
          eq(notificationsTable.type, NOTIFICATION_TYPE.PROJECT_MEMBER_ROLE_CHANGED),
        ),
      )
      .orderBy(desc(notificationsTable.createdAt))
      .limit(1);

    expect(notification).toBeDefined();
    expect(notification.actorId).toBe(owner.id);
    expect(notification.projectId).toBe(projectId);
    expect(notification.message).toContain(projectTitle);
    expect(notification.message).toContain("Project Admin");
  });

  it("allows project owner to demote admin to member and creates a notification", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.MEMBER }),
      },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: { role: string; userId: string };
    };
    expect(body.data.role).toBe(PROJECT_ROLE.MEMBER);

    const [notification] = await db
      .select()
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.recipientId, member.id),
          eq(notificationsTable.type, NOTIFICATION_TYPE.PROJECT_MEMBER_ROLE_CHANGED),
        ),
      )
      .orderBy(desc(notificationsTable.createdAt))
      .limit(1);

    expect(notification).toBeDefined();
    expect(notification.message).toContain("Member");
  });

  it("prevents admin from removing owner or another admin, and prevents self-removal", async () => {
    const removeOwnerByAdmin = await app.request(
      `/api/v1/projects/${projectId}/members/${owner.id}`,
      { method: "DELETE", headers: { Cookie: admin.cookie } },
    );
    expect(removeOwnerByAdmin.status).toBe(403);

    const removeAdminByAdmin = await app.request(
      `/api/v1/projects/${projectId}/members/${secondAdmin.id}`,
      { method: "DELETE", headers: { Cookie: admin.cookie } },
    );
    expect(removeAdminByAdmin.status).toBe(403);

    const selfRemove = await app.request(
      `/api/v1/projects/${projectId}/members/${admin.id}`,
      { method: "DELETE", headers: { Cookie: admin.cookie } },
    );
    expect(selfRemove.status).toBe(400);

    const memberRemoveOther = await app.request(
      `/api/v1/projects/${projectId}/members/${removableMember.id}`,
      { method: "DELETE", headers: { Cookie: member.cookie } },
    );
    expect(memberRemoveOther.status).toBe(403);
  });

  it("allows admin to remove standard member and keeps notification globally accessible after access loss", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/members/${removableMember.id}`,
      { method: "DELETE", headers: { Cookie: admin.cookie } },
    );
    expect(res.status).toBe(200);

    // Removed member can no longer access the project
    const projectRes = await app.request(`/api/v1/projects/${projectId}`, {
      headers: { Cookie: removableMember.cookie },
    });
    expect(projectRes.status).toBe(403);

    // Removed member still sees the removal notification in global notifications
    const notifRes = await app.request("/api/v1/notifications", {
      headers: { Cookie: removableMember.cookie },
    });
    expect(notifRes.status).toBe(200);
    const notifBody = (await notifRes.json()) as {
      data: Array<{
        type: string;
        projectId: string | null;
        message: string;
      }>;
    };
    const removalNotif = notifBody.data.find(
      (n) => n.type === NOTIFICATION_TYPE.PROJECT_MEMBER_REMOVED,
    );
    expect(removalNotif).toBeDefined();
    expect(removalNotif?.projectId).toBeNull();
    expect(removalNotif?.message).toContain(projectTitle);
  });

  it("allows owner to remove project admin and creates a global notification", async () => {
    const res = await app.request(
      `/api/v1/projects/${projectId}/members/${secondAdmin.id}`,
      { method: "DELETE", headers: { Cookie: owner.cookie } },
    );
    expect(res.status).toBe(200);

    const [notification] = await db
      .select()
      .from(notificationsTable)
      .where(
        and(
          eq(notificationsTable.recipientId, secondAdmin.id),
          eq(notificationsTable.type, NOTIFICATION_TYPE.PROJECT_MEMBER_REMOVED),
        ),
      )
      .limit(1);

    expect(notification).toBeDefined();
    expect(notification.projectId).toBeNull();
    expect(notification.message).toContain(projectTitle);
  });

  it("preserves assigned tasks when changing a member's role and notifies removed member over SSE", async () => {
    const [assignedTask] = await db
      .insert(tasksTable)
      .values({
        projectId,
        title: `Role Change Preservation ${suffix}`,
        assignedTo: member.id,
        createdBy: owner.id,
      })
      .returning({ id: tasksTable.id });

    const roleRes = await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.ADMIN }),
      },
    );
    expect(roleRes.status).toBe(200);

    const [taskAfterRoleChange] = await db
      .select({ assignedTo: tasksTable.assignedTo })
      .from(tasksTable)
      .where(eq(tasksTable.id, assignedTask.id));
    expect(taskAfterRoleChange.assignedTo).toBe(member.id);

    // Demote back to member so admin/owner can remove and verify SSE event delivery
    await app.request(
      `/api/v1/projects/${projectId}/members/${member.id}/role`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: owner.cookie,
        },
        body: JSON.stringify({ role: PROJECT_ROLE.MEMBER }),
      },
    );

    const memberEvents: string[] = [];
    const unreg = realtimeHub.register({
      id: `pm-test-${suffix}`,
      userId: member.id,
      send: (event) => {
        memberEvents.push(event);
      },
      close: () => {},
    });

    try {
      const removeRes = await app.request(
        `/api/v1/projects/${projectId}/members/${member.id}`,
        { method: "DELETE", headers: { Cookie: owner.cookie } },
      );
      expect(removeRes.status).toBe(200);

      const deadline = Date.now() + 2000;
      while (
        Date.now() < deadline &&
        !memberEvents.includes("membership:changed")
      ) {
        await new Promise((r) => setTimeout(r, 30));
      }
      expect(memberEvents).toContain("membership:changed");
    } finally {
      unreg();
    }
  });
});
