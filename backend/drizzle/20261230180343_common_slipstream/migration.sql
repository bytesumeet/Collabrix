CREATE INDEX "notifications_recipient_created_idx" ON "notifications" ("recipientId","createdAt");--> statement-breakpoint
CREATE INDEX "tasks_project_created_idx" ON "tasks" ("projectId","createdAt");--> statement-breakpoint
CREATE INDEX "tasks_assigned_updated_idx" ON "tasks" ("assignedTo","updatedAt");--> statement-breakpoint
CREATE INDEX "tasks_active_due_date_idx" ON "tasks" ("dueDate") WHERE "dueDate" IS NOT NULL AND "status" <> 'completed';--> statement-breakpoint
CREATE INDEX "task_activities_project_created_idx" ON "task_activities" ("projectId","createdAt");--> statement-breakpoint
CREATE INDEX "task_activities_task_created_idx" ON "task_activities" ("taskId","createdAt");--> statement-breakpoint
CREATE INDEX "task_comments_task_created_idx" ON "task_comments" ("taskId","createdAt");--> statement-breakpoint
CREATE INDEX "task_submissions_task_submitted_created_idx" ON "task_submissions" ("taskId","submittedAt","createdAt");