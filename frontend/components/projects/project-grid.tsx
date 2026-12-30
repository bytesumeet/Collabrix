"use client";

import { motion } from "motion/react";
import { staggerContainerVariants } from "@/components/landing/motion-primitives";
import { ProjectCard } from "@/components/projects/project-card";
import type { UserProjectItem } from "@/types/dashboard";

interface ProjectGridProps {
  projects: UserProjectItem[];
}

export function ProjectGrid({ projects }: ProjectGridProps) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} layoutMode="grid" />
      ))}
    </motion.div>
  );
}
