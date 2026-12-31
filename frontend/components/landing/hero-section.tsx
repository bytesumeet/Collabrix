"use client";

import * as React from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  RiArrowRightLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiSparklingLine,
  RiTeamLine,
  RiTimeLine,
  RiUserAddLine,
} from "@remixicon/react";
import { buttonVariants } from "@/components/ui/button";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { useCurrentUser } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const HERO_TASKS = [
  {
    id: "TSK-104",
    title: "Finalize Q4 release checklist",
    assignee: "AR",
    assigneeName: "Aarav R.",
    status: "Done",
    done: true,
    due: "Oct 18",
  },
  {
    id: "TSK-108",
    title: "Review onboarding invite flow",
    assignee: "ML",
    assigneeName: "Maya L.",
    status: "In Progress",
    done: false,
    due: "Oct 22",
  },
  {
    id: "TSK-112",
    title: "Prepare sprint retrospective notes",
    assignee: "DK",
    assigneeName: "Devon K.",
    status: "To Do",
    done: false,
    due: "Oct 24",
  },
];

const HERO_MEMBERS = [
  { initials: "AR", name: "Aarav", role: "Lead" },
  { initials: "ML", name: "Maya", role: "Design" },
  { initials: "DK", name: "Devon", role: "Eng" },
  { initials: "SP", name: "Sara", role: "PM" },
];

export function HeroSection() {
  const heroRef = React.useRef<HTMLElement>(null);
  const isHeroInView = useInView(heroRef, { amount: 0.15 });
  const shouldReduceMotion = useReducedMotion();
  const { data: currentUser, isPending: isAuthLoading } = useCurrentUser();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const progressCardY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, -18]
  );
  const activityCardY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [0, 18]
  );

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden border-b border-border/60 bg-background py-16 sm:py-24 lg:py-28"
    >
      {/* Subtle grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.22] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_55%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column: Copy & CTAs */}
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-start text-left lg:col-span-6"
          >
            <motion.div
              variants={fadeUpVariants}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs"
            >
              <span className="size-2 rounded-full bg-primary" />
              <span>
                Plan projects. Collaborate with your team. Submit work. Get it
                approved.
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUpVariants}
              className="font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]"
            >
              Everything your team needs to get work done.
            </motion.h1>

            <motion.p
              variants={fadeUpVariants}
              className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Plan projects, manage tasks, collaborate through discussions, and
              streamline work submissions and approvals — all in one place.
            </motion.p>

            <motion.div
              variants={fadeUpVariants}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              {isAuthLoading ? (
                <span
                  role="status"
                  aria-label="Checking session"
                  className="h-10 w-36 animate-pulse rounded-lg bg-muted/70"
                />
              ) : (
                <motion.a
                  href={currentUser ? "/dashboard" : "/sign-up"}
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "group h-10 gap-2 px-5 text-sm font-medium shadow-xs"
                  )}
                >
                  <span>
                    {currentUser ? "Go to Dashboard" : "Get Started"}
                  </span>
                  <RiArrowRightLine
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </motion.a>
              )}
              <motion.a
                href="#features"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-10 px-5 text-sm font-medium"
                )}
              >
                Explore Features
              </motion.a>
            </motion.div>

            <motion.div
              variants={fadeUpVariants}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/60 pt-6 text-xs text-muted-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <RiSparklingLine
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                Written work submissions &amp; approvals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RiTeamLine
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                Role-based access &amp; ⌘K search
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                Live notifications
              </span>
            </motion.div>
          </motion.div>

          {/* Right column: Custom Product Illustration */}
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-3xl bg-primary/[0.06] blur-2xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="relative mx-auto max-w-lg sm:px-4 sm:py-14 lg:max-w-none"
            >
              {/* Main Workspace Card */}
              <div className="rounded-2xl border border-border bg-card p-5 shadow-lg sm:p-6">
                {/* Workspace top bar */}
                <div className="flex items-center justify-between border-b border-border/70 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary">
                      <span className="font-mono text-xs font-semibold">Q4</span>
                    </div>
                    <div>
                      <p className="font-heading text-sm font-semibold text-card-foreground">
                        Product Launch Workspace
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Active Sprint · 12 tasks
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-2.5 py-1 text-xs font-medium text-primary">
                    <span className="size-1.5 rounded-full bg-primary" />
                    On Track
                  </span>
                </div>

                {/* Task list inside workspace */}
                <motion.div
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: {},
                    visible: {
                      transition: {
                        staggerChildren: 0.08,
                        delayChildren: 0.28,
                      },
                    },
                  }}
                  className="mt-4 space-y-2.5"
                >
                  {HERO_TASKS.map((task) => (
                    <motion.div
                      key={task.id}
                      variants={fadeUpVariants}
                      whileHover={{ x: 2 }}
                      transition={SPRING_SNAPPY}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 transition-colors hover:border-primary/35"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {task.done ? (
                          <RiCheckboxCircleFill
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          <RiCheckboxBlankCircleLine
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "truncate text-xs font-medium sm:text-sm",
                              task.done
                                ? "text-muted-foreground line-through"
                                : "text-foreground"
                            )}
                          >
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="font-mono">{task.id}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <RiTimeLine
                                className="size-3"
                                aria-hidden="true"
                              />
                              {task.due}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={cn(
                            "hidden rounded-md px-2 py-0.5 text-[11px] font-medium sm:inline-flex",
                            task.status === "Done" &&
                              "bg-primary/12 text-primary",
                            task.status === "In Progress" &&
                              "bg-secondary text-secondary-foreground",
                            task.status === "To Do" &&
                              "bg-muted text-muted-foreground"
                          )}
                        >
                          {task.status}
                        </span>
                        <span
                          title={task.assigneeName}
                          className="flex size-6 items-center justify-center rounded-full border border-border bg-muted font-mono text-[10px] font-semibold text-foreground"
                        >
                          {task.assignee}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>

                {/* Bottom team bar */}
                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-4">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {HERO_MEMBERS.map((member) => (
                        <span
                          key={member.initials}
                          title={`${member.name} (${member.role})`}
                          className="flex size-7 items-center justify-center rounded-full border-2 border-card bg-secondary font-mono text-[10px] font-semibold text-secondary-foreground"
                        >
                          {member.initials}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      4 collaborators
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground">
                    <RiUserAddLine
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    Invite
                  </span>
                </div>
              </div>

              {/* Floating Card 1: Project Progress (top-right) */}
              <motion.div
                style={{ y: progressCardY }}
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.32, ease: EASE_OUT_EXPO }}
                className="mt-4 sm:absolute sm:top-0 sm:-right-2 sm:mt-0 sm:w-48"
              >
                <motion.div
                  animate={
                    isHeroInView && !shouldReduceMotion
                      ? { y: [0, -5, 0] }
                      : { y: 0 }
                  }
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="rounded-xl border border-border bg-card/95 p-3.5 shadow-md backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Sprint Progress
                    </span>
                    <span className="font-mono text-xs font-semibold text-primary">
                      68%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div
                      initial={{ width: "0%" }}
                      whileInView={{ width: "68%" }}
                      viewport={{ once: true, amount: 0.5 }}
                      transition={{
                        duration: 0.9,
                        delay: 0.35,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    8 of 12 tasks completed
                  </p>
                </motion.div>
              </motion.div>

              {/* Floating Card 2: Live Collaboration Indicator (bottom-left) */}
              <motion.div
                style={{ y: activityCardY }}
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.42, ease: EASE_OUT_EXPO }}
                className="mt-3 sm:absolute sm:bottom-0 sm:-left-2 sm:mt-0"
              >
                <motion.div
                  animate={
                    isHeroInView && !shouldReduceMotion
                      ? { y: [0, 5, 0] }
                      : { y: 0 }
                  }
                  transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="rounded-xl border border-border bg-card/95 px-3.5 py-2.5 shadow-md backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex size-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                    </span>
                    <div>
                      <p className="text-xs font-medium text-foreground">
                        Maya updated TSK-108
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Just now · Product Launch
                      </p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
