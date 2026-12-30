ALTER TYPE "notification_type" ADD VALUE 'task_due_tomorrow';--> statement-breakpoint
ALTER TYPE "notification_type" ADD VALUE 'task_due_today';--> statement-breakpoint
ALTER TYPE "notification_type" ADD VALUE 'task_overdue';--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "dedupeKey" varchar(200);--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_dedupe_key_uidx" ON "notifications" ("dedupeKey") WHERE "dedupeKey" IS NOT NULL;