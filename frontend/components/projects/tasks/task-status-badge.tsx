import type { TaskStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

interface TaskStatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

export function TaskStatusBadge({ status, className }: TaskStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium",
        status === "completed" && "bg-primary/12 text-primary",
        status === "in_progress" &&
          "bg-secondary text-secondary-foreground",
        status === "todo" && "bg-muted text-muted-foreground",
        className
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
