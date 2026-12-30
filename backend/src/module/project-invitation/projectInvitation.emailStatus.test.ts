import { describe, expect, it, mock } from "bun:test";
import { inArray } from "drizzle-orm";
import { sign } from "hono/jwt";
import { JWT_ACCESS_TOKEN_SECRET } from "../../config/env";
import { PROJECT_ROLE } from "../../constants";
import { db } from "../../db";
import { projectsTable } from "../../db/schema/project.schema";
import { usersTable } from "../../db/schema/user.schema";

let shouldFailEmail = false;

mock.module("../../service/email.service", () => ({
  default: async () => {
    if (shouldFailEmail) {
      throw new Error("Simulated Resend failure");
    }
    return { success: true, emailId: "mock-email-id" };
  },
}));

const { default: app } = await import("../../app");

describe("Invitation emailSent status handling", () => {
  it("returns emailSent: true when email succeeds and emailSent: false when email fails while preserving invitation", async () => {
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const userIds: string[] = [];
    const projectIds: string[] = [];

    try {
      const passwordHash = await Bun.password.hash("TestPass123!");
      const [owner] = await db
        .insert(usersTable)
        .values({
          username: `es_owner_${suffix}`.slice(0, 45),
          email: `es_owner_${suffix}@example.com`,
          password: passwordHash,
          isEmailVerified: true,
        })
        .returning();
      const [invitee] = await db
        .insert(usersTable)
        .values({
          username: `es_invitee_${suffix}`.slice(0, 45),
          email: `es_invitee_${suffix}@example.com`,
          password: passwordHash,
          isEmailVerified: true,
        })
        .returning();

      userIds.push(owner.id, invitee.id);

      const token = await sign(
        {
          sub: owner.id,
          username: owner.username,
          email: owner.email,
          isEmailVerified: true,
          tokenVersion: 0,
          exp: Math.floor(Date.now() / 1000) + 3600,
        },
        JWT_ACCESS_TOKEN_SECRET,
        "HS256",
      );
      const cookie = `accessToken=${token}`;

      const projRes = await app.request("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ title: `Email Status Project ${suffix}` }),
      });
      expect(projRes.status).toBe(201);
      const projBody = (await projRes.json()) as { data: { id: string } };
      const projectId = projBody.data.id;
      projectIds.push(projectId);

      // Case 1: Resend accepts email -> emailSent: true
      shouldFailEmail = false;
      const createRes = await app.request(
        `/api/v1/projects/${projectId}/invitations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
          body: JSON.stringify({
            email: invitee.email,
            role: PROJECT_ROLE.MEMBER,
          }),
        },
      );
      expect(createRes.status).toBe(201);
      const createBody = (await createRes.json()) as {
        message: string;
        data: { id: string; status: string; emailSent: boolean };
      };
      expect(createBody.data.emailSent).toBe(true);
      expect(createBody.data.status).toBe("pending");
      expect(createBody.message).toBe("Project invitation sent successfully");

      const invitationId = createBody.data.id;

      // Case 2: Resend fails on resend -> emailSent: false, invitation preserved
      shouldFailEmail = true;
      const resendFailRes = await app.request(
        `/api/v1/projects/${projectId}/invitations/${invitationId}/resend`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
        },
      );
      expect(resendFailRes.status).toBe(200);
      const resendFailBody = (await resendFailRes.json()) as {
        message: string;
        data: { id: string; status: string; emailSent: boolean };
      };
      expect(resendFailBody.data.id).toBe(invitationId);
      expect(resendFailBody.data.status).toBe("pending");
      expect(resendFailBody.data.emailSent).toBe(false);
      expect(resendFailBody.message).toBe(
        "Invitation remains pending, but email sending failed. Please retry.",
      );

      // Case 3: Retry resend succeeds -> emailSent: true
      shouldFailEmail = false;
      const resendOkRes = await app.request(
        `/api/v1/projects/${projectId}/invitations/${invitationId}/resend`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
        },
      );
      expect(resendOkRes.status).toBe(200);
      const resendOkBody = (await resendOkRes.json()) as {
        message: string;
        data: { id: string; emailSent: boolean };
      };
      expect(resendOkBody.data.id).toBe(invitationId);
      expect(resendOkBody.data.emailSent).toBe(true);
      expect(resendOkBody.message).toBe(
        "Project invitation resent successfully",
      );
    } finally {
      if (projectIds.length > 0) {
        await db
          .delete(projectsTable)
          .where(inArray(projectsTable.id, projectIds));
      }
      if (userIds.length > 0) {
        await db.delete(usersTable).where(inArray(usersTable.id, userIds));
      }
    }
  });
});
