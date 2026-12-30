"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiArrowDownSLine,
  RiCheckLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiLoader4Line,
  RiProgress3Line,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { TaskStatusBadge } from "@/components/projects/tasks/task-status-badge";
import { useUpdateTaskStatus } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import type { TaskStatus, TaskSubmissionStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export const TASK_STATUS_OPTIONS: {
  value: TaskStatus;
  label: string;
  icon: typeof RiCheckboxBlankCircleLine;
}[] = [
  { value: "todo", label: "To Do", icon: RiCheckboxBlankCircleLine },
  { value: "in_progress", label: "In Progress", icon: RiProgress3Line },
  { value: "completed", label: "Completed", icon: RiCheckboxCircleFill },
];

export const TASK_STATUS_LABEL_MAP: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

interface TaskStatusDropdownProps {
  projectId: string;
  taskId: string;
  status: TaskStatus;
  canEdit: boolean;
  latestSubmissionStatus?: TaskSubmissionStatus | null;
  onOpenChange?: (open: boolean) => void;
  onStatusUpdated?: (nextStatus: TaskStatus) => void;
  onStatusError?: (message: string) => void;
}

export function TaskStatusDropdown({
  projectId,
  taskId,
  status,
  canEdit,
  latestSubmissionStatus,
  onOpenChange,
  onStatusUpdated,
  onStatusError,
}: TaskStatusDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const updateStatusMutation = useUpdateTaskStatus(projectId);

  const setMenuOpen = React.useCallback(
    (next: boolean) => {
      setOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, setMenuOpen]);

  if (!canEdit) {
    return <TaskStatusBadge status={status} />;
  }

  const currentOption =
    TASK_STATUS_OPTIONS.find((opt) => opt.value === status) ??
    TASK_STATUS_OPTIONS[0];
  const CurrentIcon = currentOption.icon;
  const isPending = updateStatusMutation.isPending;

  const handleSelect = async (nextStatus: TaskStatus) => {
    setMenuOpen(false);
    if (isPending || nextStatus === status) return;

    try {
      await updateStatusMutation.mutateAsync({ taskId, status: nextStatus });
      onStatusUpdated?.(nextStatus);
    } catch (error) {
      onStatusError?.(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update task status. Previous status restored."
      );
    }
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        disabled={isPending}
        onClick={() => setMenuOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Task status: ${currentOption.label}. Click to change`}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
          status === "completed" &&
            "border-primary/25 bg-primary/12 text-primary hover:bg-primary/18",
          status === "in_progress" &&
            "border-border bg-secondary text-secondary-foreground hover:bg-secondary/80",
          status === "todo" &&
            "border-border bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
        )}
      >
        {isPending ? (
          <RiLoader4Line className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <CurrentIcon className="size-3.5" aria-hidden="true" />
        )}
        <span>{currentOption.label}</span>
        <RiArrowDownSLine
          className={cn(
            "size-3.5 transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Select task status"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute right-0 z-40 mt-1.5 w-44 origin-top-right rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            {TASK_STATUS_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = option.value === status;
              const isCompletionBlocked =
                option.value === "completed" &&
                status !== "completed" &&
                latestSubmissionStatus !== "approved";

              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  disabled={isPending || isCompletionBlocked}
                  title={
                    isCompletionBlocked
                      ? "Task cannot be completed until its work submission is approved."
                      : undefined
                  }
                  onClick={() => void handleSelect(option.value)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    isSelected
                      ? "bg-primary/10 text-primary"
                      : isCompletionBlocked
                        ? "cursor-not-allowed text-muted-foreground/60"
                        : "text-foreground hover:bg-muted"
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon
                      className={cn(
                        "size-3.5",
                        option.value === "completed" &&
                          !isCompletionBlocked &&
                          "text-primary"
                      )}
                      aria-hidden="true"
                    />
                    <span>{option.label}</span>
                  </span>
                  {isSelected ? (
                    <RiCheckLine className="size-3.5" aria-hidden="true" />
                  ) : isCompletionBlocked ? (
                    <span className="font-mono text-[9px] text-muted-foreground/80">
                      Locked
                    </span>
                  ) : null}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
