"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { TaskCard } from "@/components/projects/tasks/task-card";
import type { ProjectMemberItem, ProjectTaskItem } from "@/types/dashboard";

interface TaskListProps {
  tasks: ProjectTaskItem[];
  members: ProjectMemberItem[];
}

export function TaskList({ tasks, members }: TaskListProps) {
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
        />
      ))}
    </motion.div>
  );
}
