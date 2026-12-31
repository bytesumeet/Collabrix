"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { TaskCard } from "@/components/projects/tasks/task-card";
import type {
  ProjectMemberItem,
  ProjectTaskItem,
  TaskStatus,
} from "@/types/dashboard";

interface TaskListProps {
  tasks: ProjectTaskItem[];
  members: ProjectMemberItem[];
  canEdit?: boolean;
  currentUserId?: string;
  onStatusUpdated?: (taskTitle: string, nextStatus: TaskStatus) => void;
  onStatusError?: (message: string) => void;
}

export function TaskList({
  tasks,
  members,
  canEdit = false,
  currentUserId,
  onStatusUpdated,
  onStatusError,
}: TaskListProps) {
  const memberMap = new Map(members.map((m) => [m.userId, m.username]));

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-3"
    >
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          assigneeUsername={
            task.assignedTo ? memberMap.get(task.assignedTo) : undefined
          }
          canEdit={canEdit || (Boolean(currentUserId) && task.assignedTo === currentUserId)}
          onStatusUpdated={(nextStatus) =>
            onStatusUpdated?.(task.title, nextStatus)
          }
          onStatusError={onStatusError}
        />
      ))}
    </motion.div>
  );
}
