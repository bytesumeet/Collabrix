"use client";

import * as React from "react";
import { TaskKanbanCard } from "@/components/projects/tasks/task-kanban-card";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskStatus,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface TaskKanbanColumnProps {
  status: TaskStatus;
  label: string;
  tasks: ProjectTaskItem[];
  members: ProjectMemberItem[];
  canEdit: boolean;
  currentUserId?: string;
  updatingTaskId: string | null;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, task: ProjectTaskItem) => void;
  onDropTask: (targetStatus: TaskStatus, taskId: string) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
}

export function TaskKanbanColumn({
  status,
  label,
  tasks,
  members,
  canEdit,
  currentUserId,
  updatingTaskId,
  onDragStart,
  onDropTask,
  onStatusChange,
}: TaskKanbanColumnProps) {
  const [isDragOver, setIsDragOver] = React.useState(false);
  const memberMap = React.useMemo(
    () => new Map(members.map((m) => [m.userId, m.username])),
    [members]
  );

  const canAcceptDrops = canEdit || Boolean(currentUserId);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!canAcceptDrops) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!canAcceptDrops) return;

    const droppedTaskId = e.dataTransfer.getData("text/plain");
    if (droppedTaskId) {
      onDropTask(status, droppedTaskId);
    }
  };

  return (
    <section
      aria-label={`${label} column`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex min-h-[360px] min-w-[280px] flex-1 flex-col rounded-2xl border bg-muted/35 p-3.5 transition-colors duration-150",
        isDragOver
          ? "border-primary/50 bg-primary/5"
          : "border-border"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "size-2 rounded-full",
              status === "todo" && "bg-muted-foreground/60",
              status === "in_progress" && "bg-secondary-foreground/80",
              status === "completed" && "bg-primary"
            )}
          />
          <h3 className="font-heading text-sm font-semibold text-foreground">
            {label}
          </h3>
        </div>
        <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
          {tasks.length}
        </span>
      </div>

      <div className="flex-1 space-y-2.5">
        {tasks.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 px-4 text-center text-xs text-muted-foreground">
            {isDragOver ? "Drop task here" : `No tasks in ${label}`}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskKanbanCard
              key={task.id}
              task={task}
              assigneeUsername={
                task.assignedTo ? memberMap.get(task.assignedTo) : undefined
              }
              canEdit={
                canEdit ||
                (Boolean(currentUserId) && task.assignedTo === currentUserId)
              }
              isUpdating={updatingTaskId === task.id}
              onDragStart={onDragStart}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </section>
  );
}
