import { z } from "zod";

export const createProjectInvitationSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters")
    .pipe(z.email("Invalid email address")),
});

export const invitationIdSchema = z
  .string({ error: "Invitation ID is required" })
  .trim()
  .uuid("Invalid invitation ID");

export type CreateProjectInvitationFormInput = z.infer<
  typeof createProjectInvitationSchema
>;
