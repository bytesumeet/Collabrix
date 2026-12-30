"use client";

import { motion } from "motion/react";
import {
  RiChat3Line,
  RiCheckDoubleLine,
  RiDashboardLine,
  RiFolder3Line,
  RiTaskLine,
} from "@remixicon/react";
import {
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    title: "Project Management",
    description: "Create projects, invite members, and manage roles.",
    bullets: [
      "Organize project members with Owner, Admin, and Member roles",
      "Send and manage project invitations with clear access control",
      "Track live project activity and status across initiatives",
    ],
    icon: RiFolder3Line,
    tag: "Workspace",
    span: "lg:col-span-2",
  },
  {
    title: "Task Management",
    description: "Assign tasks, set priorities, and track execution.",
    bullets: [
      "Create and assign tasks with priorities and target due dates",
      "Switch seamlessly between list view and Kanban board",
      "Stay focused on your own work through My Tasks",
    ],
    icon: RiTaskLine,
    tag: "Execution",
    span: "lg:col-span-2",
  },
  {
    title: "Team Collaboration",
    description: "Keep task discussions and updates connected.",
    bullets: [
      "Discuss work directly inside each task with inline comments",
      "Follow chronological task activity timelines from creation to completion",
      "Receive targeted notifications without noise from your own actions",
    ],
    icon: RiChat3Line,
    tag: "Collaboration",
    span: "lg:col-span-2",
  },
  {
    title: "Work Submission & Approval",
    description: "Require reviewed, approved work before closing tasks.",
    bullets: [
      "Assignees submit written work summaries directly on the task",
      "Project Owners and Admins approve work or request changes with feedback",
      "Task completion is unlocked only when the latest submission is approved",
    ],
    icon: RiCheckDoubleLine,
    tag: "Quality Gate",
    span: "lg:col-span-3",
    highlight: true,
  },
  {
    title: "Dashboard & Visibility",
    description: "Monitor everything across projects in one place.",
    bullets: [
      "Dashboard overview with project counts, assigned tasks, and recent activity",
      "Notification center with unread badges and direct deep links",
      "Workspace-wide ⌘K / Ctrl+K command palette across projects, tasks, and members",
    ],
    icon: RiDashboardLine,
    tag: "Visibility",
    span: "lg:col-span-3",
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
            Plan projects. Collaborate. Submit work. Get it approved.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Every workflow—from project invitations and task tracking to
            reviewed work submissions and global search—stays connected.
          </p>
        </FadeUp>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                variants={fadeUpVariants}
                whileHover={{ y: -4 }}
                transition={SPRING_SNAPPY}
                className={cn(
                  "group relative flex flex-col justify-between rounded-2xl border bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:shadow-md",
                  feature.highlight
                    ? "border-primary/35 bg-primary/[0.03] hover:border-primary/60"
                    : "border-border hover:border-primary/40",
                  feature.span
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={cn(
                        "flex size-10 items-center justify-center rounded-xl border transition-all duration-200 group-hover:scale-105",
                        feature.highlight
                          ? "border-primary/30 bg-primary/15 text-primary"
                          : "border-border bg-muted/60 text-foreground group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary"
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium",
                        feature.highlight
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                    >
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 font-heading text-lg font-semibold text-card-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-medium text-foreground/90">
                    {feature.description}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-primary/70" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
