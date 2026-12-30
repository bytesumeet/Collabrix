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
import { createTaskCommentService } from "../task-collaborations/taskCollaboration.service";
import {
  approveTaskSubmissionService,
  createTaskSubmissionService,
} from "../task-submissions/taskSubmission.service";
import { createTaskService, updateTaskService } from "../tasks/task.service";
import { logoutUserService } from "../users/user.service";
import { realtimeHub } from "./realtime.hub";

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
  const username = `rt_${label}_${suffix}`.slice(0, 45);
  const email = `rt_${label}_${suffix}@example.com`;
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
let projectId: string;
let taskId: string;

beforeAll(async () => {
  [owner, member, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("member"),
    createVerifiedUser("outsider"),
  ]);

  const [project] = await db
    .insert(projectsTable)
    .values({
      title: `Realtime Test ${suffix}`,
      description: "SSE integration test project",
      ownedBy: owner.id,
    })
    .returning({ id: projectsTable.id });

  projectId = project.id;
  createdProjectIds.push(projectId);

  await db.insert(projectMembersTable).values([
    { projectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId, userId: member.id, role: PROJECT_ROLE.MEMBER },
  ]);

  const task = await createTaskService({
    projectId,
    requesterId: owner.id,
    title: "Realtime integration task",
    assignedTo: member.id,
  });
  taskId = task.id;
});

afterAll(async () => {
  realtimeHub.disconnectUser(owner.id);
  realtimeHub.disconnectUser(member.id);
  realtimeHub.disconnectUser(outsider.id);

  if (createdProjectIds.length > 0) {
    await db
      .delete(projectsTable)
      .where(inArray(projectsTable.id, createdProjectIds));
  }
  if (createdUserIds.length > 0) {
    await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
  }
});

describe("Realtime SSE Hub & Route", () => {
  it("rejects unauthenticated SSE connections", async () => {
    const res = await app.request("/api/v1/realtime");
    expect(res.status).toBe(401);
  });

  it("streams initial connected event over SSE for authenticated users", async () => {
    const controller = new AbortController();
    const res = await app.request("/api/v1/realtime", {
      headers: { Cookie: owner.cookie },
      signal: controller.signal,
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const reader = res.body!.getReader();
    const { value } = await reader.read();
    const chunk = new TextDecoder().decode(value);
    expect(chunk).toContain("event: connected");
    expect(chunk).toContain(owner.id);

    controller.abort();
    await reader.cancel();
  });

  it("delivers project-scoped events only to authorized project members and disconnects on logout", async () => {
    const ownerEvents: Array<{ event: string; data: unknown }> = [];
    const memberEvents: Array<{ event: string; data: unknown }> = [];
    const outsiderEvents: Array<{ event: string; data: unknown }> = [];

    let ownerClosed = false;

    const unregOwner = realtimeHub.register({
      id: "owner-tab-1",
      userId: owner.id,
      send: (event, data) => {
        ownerEvents.push({ event, data });
      },
      close: () => {
        ownerClosed = true;
      },
    });

    const unregMember = realtimeHub.register({
      id: "member-tab-1",
      userId: member.id,
      send: (event, data) => {
        memberEvents.push({ event, data });
      },
      close: () => {},
    });

    const unregOutsider = realtimeHub.register({
      id: "outsider-tab-1",
      userId: outsider.id,
      send: (event, data) => {
        outsiderEvents.push({ event, data });
      },
      close: () => {},
    });

    // 1. Comment created
    await createTaskCommentService({
      projectId,
      taskId,
      authorId: owner.id,
      content: "Live comment check",
    });

    // 2. Submission created & approved
    const submission = await createTaskSubmissionService(
      projectId,
      taskId,
      member.id,
      "Live work submission",
    );
    await approveTaskSubmissionService(
      projectId,
      taskId,
      submission.id,
      owner.id,
      "Looks good!",
    );

    // 3. Task status updated
    await updateTaskService({
      projectId,
      taskId,
      requesterId: member.id,
      status: "completed",
    });

    // Allow async emitToProject membership queries to flush
    const deadline = Date.now() + 2500;
    while (
      Date.now() < deadline &&
      !memberEvents.some((e) => e.event === "task:updated")
    ) {
      await new Promise((r) => setTimeout(r, 50));
    }

    const memberEventNames = memberEvents.map((e) => e.event);
    const ownerEventNames = ownerEvents.map((e) => e.event);

    expect(memberEventNames).toContain("comment:created");
    expect(memberEventNames).toContain("submission:reviewed");
    expect(memberEventNames).toContain("notification:created");
    expect(memberEventNames).toContain("task:updated");

    expect(ownerEventNames).toContain("submission:created");
    expect(ownerEventNames).toContain("activity:created");
    expect(ownerEventNames).toContain("notification:created");

    // Outsider receives zero events
    expect(outsiderEvents.length).toBe(0);

    // Logout terminates active connections
    await logoutUserService(owner.id);
    expect(ownerClosed).toBe(true);
    expect(realtimeHub.getUserConnectionCount(owner.id)).toBe(0);

    unregOwner();
    unregMember();
    unregOutsider();

    // Previously issued accessToken is immediately rejected after logout (tokenVersion incremented)
    const revokedSseRes = await app.request("/api/v1/realtime", {
      headers: { Cookie: owner.cookie },
    });
    expect(revokedSseRes.status).toBe(401);

    const revokedApiRes = await app.request(`/api/v1/projects/${projectId}`, {
      headers: { Cookie: owner.cookie },
    });
    expect(revokedApiRes.status).toBe(401);
  });
});
