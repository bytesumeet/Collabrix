CREATE TYPE "project_status" AS ENUM('planning', 'on_hold', 'completed');--> statement-breakpoint
CREATE TYPE "project_invitation_status" AS ENUM('pending', 'accepted', 'rejected', 'expired');--> statement-breakpoint
CREATE TYPE "project_role" AS ENUM('project_owner', 'project_admin', 'member');--> statement-breakpoint
CREATE TYPE "task_priority" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "task_status" AS ENUM('todo', 'in_progress', 'completed');--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" varchar(150) NOT NULL,
	"description" text,
	"ownedBy" uuid NOT NULL,
	"status" "project_status" DEFAULT 'planning'::"project_status" NOT NULL,
	"dueDate" date,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"projectId" uuid NOT NULL,
	"invitedBy" uuid NOT NULL,
	"invitedUserId" uuid NOT NULL,
	"status" "project_invitation_status" DEFAULT 'pending'::"project_invitation_status" NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"projectId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	"role" "project_role" DEFAULT 'member'::"project_role" NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"projectId" uuid NOT NULL,
	"title" varchar(150) NOT NULL,
	"description" text,
	"status" "task_status" DEFAULT 'todo'::"task_status" NOT NULL,
	"priority" "task_priority" DEFAULT 'medium'::"task_priority" NOT NULL,
	"assignedTo" uuid,
	"createdBy" uuid NOT NULL,
	"dueDate" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"username" varchar(50) NOT NULL UNIQUE,
	"email" varchar(255) NOT NULL UNIQUE,
	"password" varchar(255) NOT NULL,
	"isEmailVerified" boolean DEFAULT false NOT NULL,
	"emailVerificationToken" varchar(255) UNIQUE,
	"emailVerificationTokenExpiry" timestamp with time zone,
	"forgotPasswordToken" varchar(255) UNIQUE,
	"forgotPasswordTokenExpiry" timestamp with time zone,
	"refreshToken" varchar(255),
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "projects_owned_by_idx" ON "projects" ("ownedBy");--> statement-breakpoint
CREATE INDEX "project_invitations_project_id_idx" ON "project_invitations" ("projectId");--> statement-breakpoint
CREATE INDEX "project_invitations_invited_user_id_idx" ON "project_invitations" ("invitedUserId");--> statement-breakpoint
CREATE UNIQUE INDEX "project_invitations_pending_uidx" ON "project_invitations" ("projectId","invitedUserId") WHERE "status" = 'pending';--> statement-breakpoint
CREATE INDEX "project_members_project_id_idx" ON "project_members" ("projectId");--> statement-breakpoint
CREATE INDEX "project_members_user_id_idx" ON "project_members" ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "project_members_project_user_uidx" ON "project_members" ("projectId","userId");--> statement-breakpoint
CREATE INDEX "tasks_project_id_idx" ON "tasks" ("projectId");--> statement-breakpoint
CREATE INDEX "tasks_assigned_to_idx" ON "tasks" ("assignedTo");--> statement-breakpoint
CREATE INDEX "tasks_status_idx" ON "tasks" ("status");--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_ownedBy_users_id_fkey" FOREIGN KEY ("ownedBy") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_invitedBy_users_id_fkey" FOREIGN KEY ("invitedBy") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_invitedUserId_users_id_fkey" FOREIGN KEY ("invitedUserId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignedTo_users_id_fkey" FOREIGN KEY ("assignedTo") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_createdBy_users_id_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE CASCADE;