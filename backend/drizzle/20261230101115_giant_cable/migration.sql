ALTER TYPE "project_invitation_status" ADD VALUE 'revoked';--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "lastActivityAt" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD COLUMN "role" "project_role" DEFAULT 'member'::"project_role" NOT NULL;