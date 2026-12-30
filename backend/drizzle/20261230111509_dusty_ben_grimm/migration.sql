CREATE TYPE "task_submission_status" AS ENUM('pending_review', 'approved', 'changes_requested');--> statement-breakpoint
CREATE TABLE "task_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"taskId" uuid NOT NULL,
	"projectId" uuid NOT NULL,
	"submitterId" uuid NOT NULL,
	"description" text NOT NULL,
	"reviewStatus" "task_submission_status" DEFAULT 'pending_review'::"task_submission_status" NOT NULL,
	"reviewerId" uuid,
	"reviewFeedback" text,
	"submittedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "task_submissions_task_id_idx" ON "task_submissions" ("taskId");--> statement-breakpoint
CREATE INDEX "task_submissions_project_id_idx" ON "task_submissions" ("projectId");--> statement-breakpoint
CREATE INDEX "task_submissions_submitter_id_idx" ON "task_submissions" ("submitterId");--> statement-breakpoint
CREATE INDEX "task_submissions_status_idx" ON "task_submissions" ("reviewStatus");--> statement-breakpoint
ALTER TABLE "task_submissions" ADD CONSTRAINT "task_submissions_taskId_tasks_id_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_submissions" ADD CONSTRAINT "task_submissions_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_submissions" ADD CONSTRAINT "task_submissions_submitterId_users_id_fkey" FOREIGN KEY ("submitterId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_submissions" ADD CONSTRAINT "task_submissions_reviewerId_users_id_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL;