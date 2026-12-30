"use client";

import { motion } from "motion/react";
import {
  RiFolder3Line,
  RiTaskLine,
  RiTeamLine,
  RiUserAddLine,
} from "@remixicon/react";
import {
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";

const FEATURES = [
  {
    title: "Project Management",
    description: "Create, organize and manage multiple projects.",
    detail:
      "Group initiatives, set clear goals, and keep every deliverable structured from kickoff to launch.",
    icon: RiFolder3Line,
    tag: "Workspace",
  },
  {
    title: "Task Management",
    description: "Assign tasks, track statuses and manage deadlines.",
    detail:
      "Break work into actionable tasks with owners, due dates, and clear status transitions.",
    icon: RiTaskLine,
    tag: "Execution",
  },
  {
    title: "Team Collaboration",
    description: "Bring project members together in a shared workspace.",
    detail:
      "Keep everyone aligned with shared context, clear ownership, and real-time visibility across boards.",
    icon: RiTeamLine,
    tag: "Alignment",
  },
  {
    title: "Project Invitations",
    description: "Invite team members and manage project access.",
    detail:
      "Add teammates to specific projects in seconds and manage member roles as your team grows.",
    icon: RiUserAddLine,
    tag: "Access",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-16 border-b border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeUp className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            Core Capabilities
          </p>
          <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Everything your team needs to move forward.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            From organizing projects to tracking tasks, keep your entire
            workflow connected.
          </p>
        </FadeUp>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                variants={fadeUpVariants}
                whileHover={{ y: -4 }}
                transition={SPRING_SNAPPY}
                className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/60 text-foreground transition-all duration-200 group-hover:scale-105 group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-muted-foreground">
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 font-heading text-lg font-semibold text-card-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-medium text-foreground/90">
                    {feature.description}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.detail}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
