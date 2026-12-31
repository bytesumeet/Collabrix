"use client";

import * as React from "react";
import { TaskKanbanColumn } from "@/components/projects/tasks/task-kanban-column";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskStatus,
} from "@/types/dashboard";

const KANBAN_COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To Do" },
  { status: "in_progress", label: "In Progress" },
  { status: "completed", label: "Completed" },
];

interface TaskKanbanBoardProps {
  tasks: ProjectTaskItem[];
  members: ProjectMemberItem[];
  canEdit: boolean;
  currentUserId?: string;
  updatingTaskId: string | null;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
}

export function TaskKanbanBoard({
  tasks,
  members,
  canEdit,
  currentUserId,
  updatingTaskId,
  onStatusChange,
}: TaskKanbanBoardProps) {
  const tasksByStatus = React.useMemo(() => {
    const grouped: Record<TaskStatus, ProjectTaskItem[]> = {
      todo: [],
      in_progress: [],
      completed: [],
    };
    for (const task of tasks) {
      grouped[task.status].push(task);
    }
    return grouped;
  }, [tasks]);

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    task: ProjectTaskItem
  ) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDropTask = (targetStatus: TaskStatus, taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;
    const canEditTask =
      canEdit || (Boolean(currentUserId) && task.assignedTo === currentUserId);
    if (!canEditTask) return;
    if (
      targetStatus === "completed" &&
      task.status !== "completed" &&
      task.latestSubmissionStatus !== "approved"
    ) {
      return;
    }
    onStatusChange(taskId, targetStatus);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {KANBAN_COLUMNS.map((col) => (
        <TaskKanbanColumn
          key={col.status}
          status={col.status}
          label={col.label}
          tasks={tasksByStatus[col.status]}
          members={members}
          canEdit={canEdit}
          currentUserId={currentUserId}
          updatingTaskId={updatingTaskId}
          onDragStart={handleDragStart}
          onDropTask={handleDropTask}
          onStatusChange={onStatusChange}
        />
      ))}
    </div>
  );
}
