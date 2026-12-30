CREATE TYPE "notification_type" AS ENUM('project_invitation_received', 'project_member_added', 'task_assigned', 'task_assignment_changed', 'task_comment_added', 'task_submission_approved', 'task_submission_changes_requested');--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"recipientId" uuid NOT NULL,
	"actorId" uuid,
	"type" "notification_type" NOT NULL,
	"title" varchar(160) NOT NULL,
	"message" text NOT NULL,
	"projectId" uuid,
	"taskId" uuid,
	"invitationId" uuid,
	"submissionId" uuid,
	"isRead" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "notifications_recipient_id_idx" ON "notifications" ("recipientId");--> statement-breakpoint
CREATE INDEX "notifications_recipient_read_idx" ON "notifications" ("recipientId","isRead");--> statement-breakpoint
CREATE INDEX "notifications_created_at_idx" ON "notifications" ("createdAt");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipientId_users_id_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actorId_users_id_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_taskId_tasks_id_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_invitationId_project_invitations_id_fkey" FOREIGN KEY ("invitationId") REFERENCES "project_invitations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_submissionId_task_submissions_id_fkey" FOREIGN KEY ("submissionId") REFERENCES "task_submissions"("id") ON DELETE CASCADE;