"use client";

import { motion } from "motion/react";
import {
  RiAddBoxLine,
  RiBarChartBoxLine,
  RiListCheck2,
  RiMailSendLine,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create a project.",
    description:
      "Set up a dedicated workspace for your initiative with a clear scope and timeline.",
    icon: RiAddBoxLine,
  },
  {
    step: "02",
    title: "Invite your team.",
    description:
      "Send project invitations and bring designers, engineers, and stakeholders together.",
    icon: RiMailSendLine,
  },
  {
    step: "03",
    title: "Assign and organize tasks.",
    description:
      "Break milestones into manageable tasks, set due dates, and assign clear owners.",
    icon: RiListCheck2,
  },
  {
    step: "04",
    title: "Track progress and collaborate.",
    description:
      "Monitor completion rates, spot bottlenecks early, and celebrate shipped work.",
    icon: RiBarChartBoxLine,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-b border-border/60 bg-muted/30 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeUp className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            How It Works
          </p>
          <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            From idea to execution, together.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Get your workspace running in minutes with a workflow designed for
            clarity and momentum.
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
            className="pointer-events-none absolute top-10 right-12 left-12 hidden h-px origin-left bg-border lg:block"
          />

          <motion.ol
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.step}
                  variants={fadeUpVariants}
                  whileHover={{ y: -3 }}
                  transition={SPRING_SNAPPY}
                  className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="relative z-10 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      STEP {item.step}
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
