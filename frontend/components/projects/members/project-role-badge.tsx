import { PROJECT_ROLE_LABELS } from "@/components/projects/project-card";
import type { ProjectRole } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface ProjectRoleBadgeProps {
  role: ProjectRole;
  className?: string;
}

export function ProjectRoleBadge({ role, className }: ProjectRoleBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium",
        role === "project_owner" &&
          "border-primary/30 bg-primary/12 text-primary",
        role === "project_admin" &&
          "border-border bg-secondary text-secondary-foreground",
        role === "member" && "border-border bg-muted/70 text-muted-foreground",
        className
      )}
    >
      {PROJECT_ROLE_LABELS[role]}
    </span>
  );
}
