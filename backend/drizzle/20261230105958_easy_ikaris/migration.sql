CREATE TYPE "task_activity_event" AS ENUM('task_created', 'task_updated', 'status_changed', 'priority_changed', 'assignee_changed', 'task_completed', 'task_reopened');--> statement-breakpoint
CREATE TABLE "task_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"taskId" uuid NOT NULL,
	"projectId" uuid NOT NULL,
	"actorId" uuid NOT NULL,
	"eventType" "task_activity_event" NOT NULL,
	"metadata" jsonb,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"taskId" uuid NOT NULL,
	"projectId" uuid NOT NULL,
	"authorId" uuid NOT NULL,
	"content" text NOT NULL,
	"isEdited" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "task_activities_task_id_idx" ON "task_activities" ("taskId");--> statement-breakpoint
CREATE INDEX "task_activities_project_id_idx" ON "task_activities" ("projectId");--> statement-breakpoint
CREATE INDEX "task_activities_created_at_idx" ON "task_activities" ("createdAt");--> statement-breakpoint
CREATE INDEX "task_comments_task_id_idx" ON "task_comments" ("taskId");--> statement-breakpoint
CREATE INDEX "task_comments_project_id_idx" ON "task_comments" ("projectId");--> statement-breakpoint
CREATE INDEX "task_comments_author_id_idx" ON "task_comments" ("authorId");--> statement-breakpoint
ALTER TABLE "task_activities" ADD CONSTRAINT "task_activities_taskId_tasks_id_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_activities" ADD CONSTRAINT "task_activities_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_activities" ADD CONSTRAINT "task_activities_actorId_users_id_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_comments" ADD CONSTRAINT "task_comments_taskId_tasks_id_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_comments" ADD CONSTRAINT "task_comments_projectId_projects_id_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "task_comments" ADD CONSTRAINT "task_comments_authorId_users_id_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE;