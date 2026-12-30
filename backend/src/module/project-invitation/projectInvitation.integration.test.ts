import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { projectInvitationsTable } from "../../db/schema/projectInvitation.schema";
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

async function createVerifiedTestUser(label: string): Promise<TestUser> {
  const username = `test_${label}_${suffix}`.slice(0, 45);
  const email = `test_${label}_${suffix}@example.com`;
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

describe("Project Invitation Management & Activity Tracking Integration", () => {
  let owner: TestUser;
  let adminInvitee: TestUser;
  let memberInvitee: TestUser;
  let rejectInvitee: TestUser;
  let expiredInvitee: TestUser;
  let outsider: TestUser;
  let projectId: string;
  let adminInvitationId: string;
  let memberInvitationId: string;
  let rejectInvitationId: string;
  let expiredInvitationId: string;

  beforeAll(async () => {
    [owner, adminInvitee, memberInvitee, rejectInvitee, expiredInvitee, outsider] =
      await Promise.all([
        createVerifiedTestUser("owner"),
        createVerifiedTestUser("admin"),
        createVerifiedTestUser("member"),
        createVerifiedTestUser("reject"),
        createVerifiedTestUser("expired"),
        createVerifiedTestUser("outsider"),
      ]);

    const res = await authedRequest("/api/v1/projects", owner.cookie, {
      method: "POST",
      body: JSON.stringify({
        title: `Integration Project ${suffix}`,
        description: "Isolated integration test project",
      }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      data: { id: string; lastActivityAt: string };
    };
    projectId = body.data.id;
    createdProjectIds.push(projectId);
    expect(body.data.lastActivityAt).toBeTruthy();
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

  it("rejects unauthenticated requests with 401", async () => {
    const fakeId = "00000000-0000-0000-0000-000000000001";
    const [listRes, lookupRes, resendRes, revokeRes] = await Promise.all([
      app.request(`/api/v1/projects/${projectId}/invitations`),
      app.request(`/api/v1/project-invitations/${fakeId}`),
      app.request(`/api/v1/projects/${projectId}/invitations/${fakeId}/resend`, {
        method: "POST",
      }),
      app.request(`/api/v1/projects/${projectId}/invitations/${fakeId}`, {
        method: "DELETE",
      }),
    ]);

    expect(listRes.status).toBe(401);
    expect(lookupRes.status).toBe(401);
    expect(resendRes.status).toBe(401);
    expect(revokeRes.status).toBe(401);
  });

  it("forbids assigning project_owner via invitation and allows project_admin and member", async () => {
    const ownerRoleRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: adminInvitee.email,
          role: PROJECT_ROLE.OWNER,
        }),
      },
    );
    expect(ownerRoleRes.status).toBe(400);

    const adminRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: adminInvitee.email,
          role: PROJECT_ROLE.ADMIN,
        }),
      },
    );
    expect(adminRes.status).toBe(201);
    const adminBody = (await adminRes.json()) as {
      message: string;
      data: { id: string; role: string; status: string; emailSent: boolean };
    };
    expect(adminBody.data.role).toBe(PROJECT_ROLE.ADMIN);
    expect(adminBody.data.status).toBe("pending");
    expect(adminBody.data.emailSent).toBe(false);
    expect(adminBody.message).toBe(
      "Invitation created, but email sending failed. Please retry.",
    );
    adminInvitationId = adminBody.data.id;

    const dupRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: adminInvitee.email,
          role: PROJECT_ROLE.MEMBER,
        }),
      },
    );
    expect(dupRes.status).toBe(409);

    const memberRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: memberInvitee.email,
          role: PROJECT_ROLE.MEMBER,
        }),
      },
    );
    expect(memberRes.status).toBe(201);
    const memberBody = (await memberRes.json()) as {
      data: { id: string; role: string };
    };
    expect(memberBody.data.role).toBe(PROJECT_ROLE.MEMBER);
    memberInvitationId = memberBody.data.id;
  });

  it("lists project invitations for owner and forbids outsider", async () => {
    const outsiderRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      outsider.cookie,
    );
    expect(outsiderRes.status).toBe(403);

    const ownerRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
    );
    expect(ownerRes.status).toBe(200);
    const body = (await ownerRes.json()) as {
      data: Array<{
        id: string;
        role: string;
        invitedUser: { email: string };
      }>;
    };
    expect(body.data.length).toBeGreaterThanOrEqual(2);
    expect(body.data.some((i) => i.id === adminInvitationId)).toBe(true);
  });

  it("looks up single invitation for recipient/owner and forbids outsider", async () => {
    const outsiderRes = await authedRequest(
      `/api/v1/project-invitations/${adminInvitationId}`,
      outsider.cookie,
    );
    expect(outsiderRes.status).toBe(403);

    const recipientRes = await authedRequest(
      `/api/v1/project-invitations/${adminInvitationId}`,
      adminInvitee.cookie,
    );
    expect(recipientRes.status).toBe(200);
    const body = (await recipientRes.json()) as {
      data: { id: string; role: string; project: { id: string } };
    };
    expect(body.data.id).toBe(adminInvitationId);
    expect(body.data.role).toBe(PROJECT_ROLE.ADMIN);
    expect(body.data.project.id).toBe(projectId);
  });

  it("resends pending invitation preserving id, extending expiresAt, and updating lastActivityAt", async () => {
    const [beforeProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    const [beforeInv] = await db
      .select({ expiresAt: projectInvitationsTable.expiresAt })
      .from(projectInvitationsTable)
      .where(eq(projectInvitationsTable.id, adminInvitationId));

    await new Promise((r) => setTimeout(r, 25));

    const resendRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations/${adminInvitationId}/resend`,
      owner.cookie,
      { method: "POST" },
    );
    expect(resendRes.status).toBe(200);
    const resendBody = (await resendRes.json()) as {
      message: string;
      data: { id: string; expiresAt: string; emailSent: boolean };
    };
    expect(resendBody.data.id).toBe(adminInvitationId);
    expect(resendBody.data.emailSent).toBe(false);
    expect(resendBody.message).toBe(
      "Invitation remains pending, but email sending failed. Please retry.",
    );
    expect(new Date(resendBody.data.expiresAt).getTime()).toBeGreaterThan(
      beforeInv.expiresAt.getTime(),
    );

    const [afterProject] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    expect(afterProject.lastActivityAt.getTime()).toBeGreaterThan(
      beforeProject.lastActivityAt.getTime(),
    );
  });

  it("accepts invitation and assigns stored project_admin role", async () => {
    const acceptRes = await authedRequest(
      `/api/v1/project-invitations/${adminInvitationId}/accept`,
      adminInvitee.cookie,
      { method: "POST" },
    );
    expect(acceptRes.status).toBe(200);
    const acceptBody = (await acceptRes.json()) as {
      data: {
        invitation: { status: string };
        member: { role: string };
      };
    };
    expect(acceptBody.data.invitation.status).toBe("accepted");
    expect(acceptBody.data.member.role).toBe(PROJECT_ROLE.ADMIN);

    // Admin can now list project invitations
    const adminListRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      adminInvitee.cookie,
    );
    expect(adminListRes.status).toBe(200);

    // Cannot revoke an already accepted invitation
    const revokeAcceptedRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations/${adminInvitationId}`,
      owner.cookie,
      { method: "DELETE" },
    );
    expect(revokeAcceptedRes.status).toBe(400);
  });

  it("revokes a pending invitation and prevents resending or accepting it", async () => {
    const revokeRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations/${memberInvitationId}`,
      owner.cookie,
      { method: "DELETE" },
    );
    expect(revokeRes.status).toBe(200);
    const revokeBody = (await revokeRes.json()) as {
      data: { status: string };
    };
    expect(revokeBody.data.status).toBe("revoked");

    const resendRevokedRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations/${memberInvitationId}/resend`,
      owner.cookie,
      { method: "POST" },
    );
    expect(resendRevokedRes.status).toBe(400);

    const acceptRevokedRes = await authedRequest(
      `/api/v1/project-invitations/${memberInvitationId}/accept`,
      memberInvitee.cookie,
      { method: "POST" },
    );
    expect(acceptRevokedRes.status).toBe(400);
  });

  it("rejects a pending invitation", async () => {
    const createRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: rejectInvitee.email,
          role: PROJECT_ROLE.MEMBER,
        }),
      },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { data: { id: string } };
    rejectInvitationId = created.data.id;

    const rejectRes = await authedRequest(
      `/api/v1/project-invitations/${rejectInvitationId}/reject`,
      rejectInvitee.cookie,
      { method: "POST" },
    );
    expect(rejectRes.status).toBe(200);
    const rejectBody = (await rejectRes.json()) as {
      data: { status: string };
    };
    expect(rejectBody.data.status).toBe("rejected");
  });

  it("handles expired invitations on lookup and accept", async () => {
    const createRes = await authedRequest(
      `/api/v1/projects/${projectId}/invitations`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({
          email: expiredInvitee.email,
          role: PROJECT_ROLE.MEMBER,
        }),
      },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { data: { id: string } };
    expiredInvitationId = created.data.id;

    await db
      .update(projectInvitationsTable)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(projectInvitationsTable.id, expiredInvitationId));

    const lookupRes = await authedRequest(
      `/api/v1/project-invitations/${expiredInvitationId}`,
      expiredInvitee.cookie,
    );
    expect(lookupRes.status).toBe(200);
    const lookupBody = (await lookupRes.json()) as {
      data: { status: string };
    };
    expect(lookupBody.data.status).toBe("expired");

    const acceptRes = await authedRequest(
      `/api/v1/project-invitations/${expiredInvitationId}/accept`,
      expiredInvitee.cookie,
      { method: "POST" },
    );
    expect(acceptRes.status).toBe(400);
  });

  it("updates lastActivityAt on task creation and member removal", async () => {
    const [beforeTask] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    await new Promise((r) => setTimeout(r, 25));

    const taskRes = await authedRequest(
      `/api/v1/projects/${projectId}/tasks`,
      owner.cookie,
      {
        method: "POST",
        body: JSON.stringify({ title: "Activity verification task" }),
      },
    );
    expect(taskRes.status).toBe(201);

    const [afterTask] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    expect(afterTask.lastActivityAt.getTime()).toBeGreaterThan(
      beforeTask.lastActivityAt.getTime(),
    );

    await new Promise((r) => setTimeout(r, 25));

    const removeRes = await authedRequest(
      `/api/v1/projects/${projectId}/members/${adminInvitee.id}`,
      owner.cookie,
      { method: "DELETE" },
    );
    expect(removeRes.status).toBe(200);

    const [afterRemove] = await db
      .select({ lastActivityAt: projectsTable.lastActivityAt })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    expect(afterRemove.lastActivityAt.getTime()).toBeGreaterThan(
      afterTask.lastActivityAt.getTime(),
    );
  });
});
