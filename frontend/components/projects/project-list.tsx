"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { ProjectCard } from "@/components/projects/project-card";
import type { UserProjectItem } from "@/types/dashboard";

interface ProjectListProps {
  projects: UserProjectItem[];
}

export function ProjectList({ projects }: ProjectListProps) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-3"
    >
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} layoutMode="list" />
      ))}
    </motion.div>
  );
}
