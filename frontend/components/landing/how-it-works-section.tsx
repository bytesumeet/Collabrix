"use client";

import { motion } from "motion/react";
import {
  RiAddBoxLine,
  RiChat3Line,
  RiCheckDoubleLine,
  RiListCheck2,
  RiSendPlane2Line,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create",
    description:
      "Create a project, invite teammates by role, and outline the work ahead.",
    icon: RiAddBoxLine,
    featured: false,
  },
  {
    step: "02",
    title: "Assign",
    description:
      "Break initiatives into tasks with priorities, due dates, and clear assignees.",
    icon: RiListCheck2,
    featured: false,
  },
  {
    step: "03",
    title: "Collaborate",
    description:
      "Discuss details in task comments, follow activity timelines, and stay notified.",
    icon: RiChat3Line,
    featured: false,
  },
  {
    step: "04",
    title: "Submit",
    description:
      "Assignees submit written work summaries directly on the task for review.",
    icon: RiSendPlane2Line,
    featured: true,
  },
  {
    step: "05",
    title: "Approve",
    description:
      "Owners or Admins approve work or request changes—unlocking task completion.",
    icon: RiCheckDoubleLine,
    featured: true,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-b border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeUp className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            How It Works
          </p>
          <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Create → Assign → Collaborate → Submit → Approve
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            A structured five-stage workflow that keeps every task moving from
            kickoff to verified completion.
          </p>
        </FadeUp>

        <div className="relative mt-14">
          {/* Desktop connecting line */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.75, delay: 0.15, ease: EASE_OUT_EXPO }}
            className="pointer-events-none absolute top-10 right-10 left-10 hidden h-px origin-left bg-border lg:block"
          />

          <motion.ol
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5"
          >
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.step}
                  variants={fadeUpVariants}
                  whileHover={{ y: -3 }}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    "group relative flex flex-col rounded-2xl border bg-card p-5 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:shadow-sm",
                    item.featured
                      ? "border-primary/40 bg-primary/[0.03] hover:border-primary/65"
                      : "border-border hover:border-primary/35"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={cn(
                        "relative z-10 flex size-10 items-center justify-center rounded-xl shadow-xs transition-transform duration-200 group-hover:scale-105",
                        item.featured
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground"
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span
                      className={cn(
                        "font-mono text-xs font-semibold",
                        item.featured
                          ? "text-primary"
                          : "text-muted-foreground"
                      )}
                    >
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-5 font-heading text-lg font-semibold text-card-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </motion.li>
              );
            })}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}
