import type { TaskPriority } from "@/types/dashboard";
import { cn } from "@/lib/utils";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

interface TaskPriorityBadgeProps {
  priority: TaskPriority;
  className?: string;
}

export function TaskPriorityBadge({
  priority,
  className,
}: TaskPriorityBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium",
        priority === "high" &&
          "border border-primary/25 bg-primary/10 text-primary",
        priority === "medium" && "bg-secondary text-secondary-foreground",
        priority === "low" && "bg-muted text-muted-foreground",
        className
      )}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
