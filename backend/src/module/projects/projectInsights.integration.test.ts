import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import app from "../../app";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import {
  PROJECT_ROLE,
  TASK_PRIORITY,
  TASK_STATUS,
  TASK_SUBMISSION_STATUS,
} from "../../constants";
import { db } from "../../db";
import { projectMembersTable } from "../../db/schema/projectMember.schema";
import { projectsTable } from "../../db/schema/project.schema";
import { tasksTable } from "../../db/schema/task.schema";
import { taskSubmissionsTable } from "../../db/schema/taskSubmission.schema";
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
  const username = `ins_${label}_${suffix}`.slice(0, 45);
  const email = `ins_${label}_${suffix}@example.com`;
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
let emptyProjectId: string;
let richProjectId: string;

beforeAll(async () => {
  [owner, member, outsider] = await Promise.all([
    createVerifiedUser("owner"),
    createVerifiedUser("member"),
    createVerifiedUser("out"),
  ]);

  const [emptyProj, richProj] = await db
    .insert(projectsTable)
    .values([
      { title: `Empty Insights ${suffix}`, ownedBy: owner.id },
      { title: `Rich Insights ${suffix}`, ownedBy: owner.id },
    ])
    .returning({ id: projectsTable.id });

  emptyProjectId = emptyProj.id;
  richProjectId = richProj.id;
  createdProjectIds.push(emptyProjectId, richProjectId);

  await db.insert(projectMembersTable).values([
    { projectId: emptyProjectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: richProjectId, userId: owner.id, role: PROJECT_ROLE.OWNER },
    { projectId: richProjectId, userId: member.id, role: PROJECT_ROLE.MEMBER },
  ]);

  const now = new Date();
  const fortyDaysAgo = new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const [tCompleted, tInProgress, tOverdue] = await db
    .insert(tasksTable)
    .values([
      {
        projectId: richProjectId,
        title: "Completed Task",
        status: TASK_STATUS.COMPLETED,
        priority: TASK_PRIORITY.HIGH,
        assignedTo: member.id,
        createdBy: owner.id,
        createdAt: fortyDaysAgo,
      },
      {
        projectId: richProjectId,
        title: "Active Task",
        status: TASK_STATUS.IN_PROGRESS,
        priority: TASK_PRIORITY.MEDIUM,
        assignedTo: member.id,
        createdBy: owner.id,
        dueDate: inThreeDays,
        createdAt: now,
      },
      {
        projectId: richProjectId,
        title: "Overdue Task",
        status: TASK_STATUS.TODO,
        priority: TASK_PRIORITY.LOW,
        assignedTo: owner.id,
        createdBy: owner.id,
        dueDate: yesterday,
        createdAt: now,
      },
    ])
    .returning({ id: tasksTable.id });

  await db.insert(taskSubmissionsTable).values([
    {
      taskId: tCompleted.id,
      projectId: richProjectId,
      submitterId: member.id,
      description: "Approved work",
      reviewStatus: TASK_SUBMISSION_STATUS.APPROVED,
      submittedAt: fortyDaysAgo,
    },
    {
      taskId: tInProgress.id,
      projectId: richProjectId,
      submitterId: member.id,
      description: "Pending work",
      reviewStatus: TASK_SUBMISSION_STATUS.PENDING_REVIEW,
      submittedAt: now,
    },
    {
      taskId: tOverdue.id,
      projectId: richProjectId,
      submitterId: owner.id,
      description: "Needs changes",
      reviewStatus: TASK_SUBMISSION_STATUS.CHANGES_REQUESTED,
      submittedAt: now,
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

describe("GET /api/v1/projects/:projectId/insights", () => {
  it("rejects unauthenticated and non-member requests", async () => {
    const unauth = await app.request(
      `/api/v1/projects/${richProjectId}/insights`,
    );
    expect(unauth.status).toBe(401);

    const forbidden = await app.request(
      `/api/v1/projects/${richProjectId}/insights`,
      { headers: { Cookie: outsider.cookie } },
    );
    expect(forbidden.status).toBe(403);
  });

  it("returns zeroed metrics for empty projects", async () => {
    const res = await app.request(
      `/api/v1/projects/${emptyProjectId}/insights`,
      { headers: { Cookie: owner.cookie } },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: {
        overview: { totalTasks: number; completionPercentage: number };
        submissions: { total: number };
      };
    };
    expect(body.data.overview.totalTasks).toBe(0);
    expect(body.data.overview.completionPercentage).toBe(0);
    expect(body.data.submissions.total).toBe(0);
  });

  it("returns accurate overview, distributions, deadlines, submissions, workload, and range filtering", async () => {
    const allRes = await app.request(
      `/api/v1/projects/${richProjectId}/insights?range=all`,
      { headers: { Cookie: member.cookie } },
    );
    expect(allRes.status).toBe(200);
    const allBody = (await allRes.json()) as {
      data: {
        overview: {
          totalTasks: number;
          completedTasks: number;
          inProgressTasks: number;
          todoTasks: number;
          overdueTasks: number;
          completionPercentage: number;
        };
        taskDistribution: { totalInRange: number };
        deadlines: { overdue: number; dueNext7Days: number };
        submissions: {
          total: number;
          pendingReview: number;
          approved: number;
          changesRequested: number;
        };
        teamWorkload: Array<{
          userId: string;
          totalAssigned: number;
          completed: number;
          overdue: number;
        }>;
      };
    };

    expect(allBody.data.overview).toEqual({
      totalTasks: 3,
      completedTasks: 1,
      inProgressTasks: 1,
      todoTasks: 1,
      overdueTasks: 1,
      completionPercentage: 33,
    });
    expect(allBody.data.taskDistribution.totalInRange).toBe(3);
    expect(allBody.data.deadlines.overdue).toBe(1);
    expect(allBody.data.deadlines.dueNext7Days).toBe(1);
    expect(allBody.data.submissions).toEqual({
      total: 3,
      pendingReview: 1,
      approved: 1,
      changesRequested: 1,
    });

    const memberWorkload = allBody.data.teamWorkload.find(
      (w) => w.userId === member.id,
    );
    expect(memberWorkload?.totalAssigned).toBe(2);
    expect(memberWorkload?.completed).toBe(1);

    // 7d range filters out the 40-day-old task and submission while keeping overview intact
    const sevenRes = await app.request(
      `/api/v1/projects/${richProjectId}/insights?range=7d`,
      { headers: { Cookie: owner.cookie } },
    );
    expect(sevenRes.status).toBe(200);
    const sevenBody = (await sevenRes.json()) as typeof allBody;
    expect(sevenBody.data.overview.totalTasks).toBe(3);
    expect(sevenBody.data.taskDistribution.totalInRange).toBe(2);
    expect(sevenBody.data.submissions.total).toBe(2);
    expect(sevenBody.data.submissions.approved).toBe(0);
  });

  it("aggregates a 2,000-task project accurately via SQL", async () => {
    const [scaleProj] = await db
      .insert(projectsTable)
      .values({ title: `Scale Insights ${suffix}`, ownedBy: owner.id })
      .returning({ id: projectsTable.id });
    createdProjectIds.push(scaleProj.id);

    await db.insert(projectMembersTable).values([
      { projectId: scaleProj.id, userId: owner.id, role: PROJECT_ROLE.OWNER },
      { projectId: scaleProj.id, userId: member.id, role: PROJECT_ROLE.MEMBER },
    ]);

    const batchRows = Array.from({ length: 2000 }, (_, i) => ({
      projectId: scaleProj.id,
      title: `Scale Task ${i + 1}`,
      status:
        i % 2 === 0
          ? TASK_STATUS.COMPLETED
          : i % 4 === 1
            ? TASK_STATUS.IN_PROGRESS
            : TASK_STATUS.TODO,
      priority:
        i % 3 === 0 ? TASK_PRIORITY.HIGH : TASK_PRIORITY.MEDIUM,
      assignedTo: i % 2 === 0 ? member.id : owner.id,
      createdBy: owner.id,
    }));

    for (let i = 0; i < batchRows.length; i += 500) {
      await db.insert(tasksTable).values(batchRows.slice(i, i + 500));
    }

    const t0 = performance.now();
    const res = await app.request(
      `/api/v1/projects/${scaleProj.id}/insights?range=all`,
      { headers: { Cookie: owner.cookie } },
    );
    const elapsedMs = performance.now() - t0;
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: {
        overview: {
          totalTasks: number;
          completedTasks: number;
          completionPercentage: number;
        };
      };
    };
    expect(body.data.overview.totalTasks).toBe(2000);
    expect(body.data.overview.completedTasks).toBe(1000);
    expect(body.data.overview.completionPercentage).toBe(50);
    console.log(
      `SQL Insights on 2,000 tasks completed in ${elapsedMs.toFixed(2)} ms`,
    );
  }, 20000);
});
