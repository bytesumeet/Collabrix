"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiEyeLine,
  RiFolderOpenLine,
  RiProgress3Line,
  RiTeamLine,
  RiUserAddLine,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
} from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

type TaskStatus = "All" | "In Progress" | "To Do" | "Done";

interface SampleTask {
  id: string;
  title: string;
  status: Exclude<TaskStatus, "All">;
  priority: "High" | "Medium" | "Low";
  submission?: "Approved" | "Pending Review" | "Changes Requested";
  assignee: { initials: string; name: string };
  dueDate: string;
}

const SAMPLE_MEMBERS = [
  { initials: "AR", name: "Aarav Rao", role: "Project Owner", status: "Active" },
  { initials: "ML", name: "Maya Lin", role: "Product Design", status: "Active" },
  { initials: "DK", name: "Devon King", role: "Frontend Eng", status: "Active" },
  { initials: "SP", name: "Sara Patel", role: "QA Lead", status: "Invited" },
];

const SAMPLE_TASKS: SampleTask[] = [
  {
    id: "CLX-201",
    title: "Finalize workspace navigation architecture",
    status: "Done",
    priority: "High",
    submission: "Approved",
    assignee: { initials: "AR", name: "Aarav Rao" },
    dueDate: "Oct 16",
  },
  {
    id: "CLX-204",
    title: "Design project invitation email templates",
    status: "In Progress",
    priority: "High",
    submission: "Pending Review",
    assignee: { initials: "ML", name: "Maya Lin" },
    dueDate: "Oct 21",
  },
  {
    id: "CLX-207",
    title: "Build task filtering and deadline indicators",
    status: "In Progress",
    priority: "Medium",
    submission: "Changes Requested",
    assignee: { initials: "DK", name: "Devon King" },
    dueDate: "Oct 23",
  },
  {
    id: "CLX-210",
    title: "Verify role permissions for invited members",
    status: "To Do",
    priority: "Medium",
    assignee: { initials: "SP", name: "Sara Patel" },
    dueDate: "Oct 26",
  },
  {
    id: "CLX-214",
    title: "Publish release notes for beta workspace",
    status: "To Do",
    priority: "Low",
    assignee: { initials: "AR", name: "Aarav Rao" },
    dueDate: "Oct 29",
  },
];

const STATUS_TABS: TaskStatus[] = ["All", "In Progress", "To Do", "Done"];

export function ProductShowcaseSection() {
  const [activeFilter, setActiveFilter] = React.useState<TaskStatus>("All");

  const filteredTasks = React.useMemo(() => {
    if (activeFilter === "All") return SAMPLE_TASKS;
    return SAMPLE_TASKS.filter((task) => task.status === activeFilter);
  }, [activeFilter]);

  const doneCount = SAMPLE_TASKS.filter((t) => t.status === "Done").length;
  const inProgressCount = SAMPLE_TASKS.filter(
    (t) => t.status === "In Progress"
  ).length;
  const todoCount = SAMPLE_TASKS.filter((t) => t.status === "To Do").length;

  return (
    <section
      id="about"
      className="scroll-mt-16 border-b border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeUp className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
              Product Preview
            </p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              A clear view of every project, task, and teammate.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Collabrix brings project overview, member roles, task discussions,
              activity timelines, work submissions, notifications, and ⌘K
              search into one structured interface.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-muted/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground md:self-auto">
            <RiEyeLine className="size-3.5 text-primary" aria-hidden="true" />
            <span>Interactive Preview · Sample Data</span>
          </div>
        </FadeUp>

        {/* Workspace Preview Frame */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="mt-10 overflow-hidden rounded-2xl border border-border bg-card shadow-lg"
        >
          {/* Window Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-border" />
                <span className="size-2.5 rounded-full bg-border" />
                <span className="size-2.5 rounded-full bg-border" />
              </div>
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <RiFolderOpenLine
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Website Redesign &amp; Launch</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
                ⌘K Search
              </span>
              <span className="hidden items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
                <span className="size-1.5 rounded-full bg-primary" />
                3 unread
              </span>
              <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                Preview Mode (Sample Workspace)
              </span>
            </div>
          </div>

          {/* Main Preview Grid */}
          <div className="grid divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Left Sidebar: Project Overview & Members */}
            <div className="space-y-6 p-5 sm:p-6 lg:col-span-4">
              {/* Project Overview */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-sm font-semibold text-card-foreground">
                    Project Overview
                  </h3>
                  <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    Active
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Coordinate marketing site updates, onboarding flows, and Q4
                  release milestones across design and engineering.
                </p>

                <div className="mt-4 rounded-xl border border-border/80 bg-background/60 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <RiProgress3Line
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Overall Progress
                    </span>
                    <span className="font-mono font-semibold text-primary">
                      64%
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <motion.div
                      initial={{ width: "0%" }}
                      whileInView={{ width: "64%" }}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        duration: 0.9,
                        delay: 0.2,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/60 pt-3 text-center">
                    <div>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {doneCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Done</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {inProgressCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Active
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {todoCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">To Do</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Members */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-card-foreground">
                    <RiTeamLine
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    Project Members
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground">
                    <RiUserAddLine
                      className="size-3 text-primary"
                      aria-hidden="true"
                    />
                    Invite
                  </span>
                </div>

                <ul className="mt-3 space-y-2.5">
                  {SAMPLE_MEMBERS.map((member) => (
                    <li
                      key={member.initials}
                      className="flex items-center justify-between rounded-xl border border-border/70 bg-background/50 px-3 py-2 transition-colors hover:border-border"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center rounded-full bg-secondary font-mono text-[11px] font-semibold text-secondary-foreground">
                          {member.initials}
                        </span>
                        <div>
                          <p className="text-xs font-medium text-foreground">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {member.role}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-medium",
                          member.status === "Active"
                            ? "bg-primary/12 text-primary"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {member.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Main Panel: Task Management Interface */}
            <div className="flex flex-col p-5 sm:p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div>
                  <h3 className="font-heading text-base font-semibold text-card-foreground">
                    Task Management
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Filter sample tasks by status to inspect workspace tracking
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter sample tasks by status"
                  className="inline-flex rounded-lg border border-border bg-muted/50 p-1"
                >
                  {STATUS_TABS.map((tab) => {
                    const isActive = activeFilter === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveFilter(tab)}
                        className={cn(
                          "relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                          isActive
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="showcase-tab-pill"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-md bg-background shadow-2xs"
                          />
                        )}
                        <span className="relative z-10">{tab}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Task Rows */}
              <div className="mt-4 flex-1 space-y-2.5">
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5 transition-colors hover:border-primary/35 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3 sm:items-center">
                        {task.status === "Done" ? (
                          <RiCheckboxCircleFill
                            className="mt-0.5 size-4 shrink-0 text-primary sm:mt-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <RiCheckboxBlankCircleLine
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground sm:mt-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "text-sm font-medium",
                              task.status === "Done"
                                ? "text-muted-foreground line-through"
                                : "text-foreground"
                            )}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono text-[11px]">
                              {task.id}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <RiCalendarLine
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Due {task.dueDate}
                            </span>
                            {task.submission && (
                              <>
                                <span>·</span>
                                <span
                                  className={cn(
                                    "font-mono text-[10px] font-medium",
                                    task.submission === "Approved" &&
                                      "text-emerald-600 dark:text-emerald-400",
                                    task.submission === "Pending Review" &&
                                      "text-amber-600 dark:text-amber-400",
                                    task.submission === "Changes Requested" &&
                                      "text-destructive"
                                  )}
                                >
                                  {task.submission}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-medium",
                            task.priority === "High" &&
                              "border border-primary/25 bg-primary/10 text-primary",
                            task.priority === "Medium" &&
                              "bg-secondary text-secondary-foreground",
                            task.priority === "Low" &&
                              "bg-muted text-muted-foreground"
                          )}
                        >
                          {task.priority}
                        </span>

                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-medium",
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
                          title={task.assignee.name}
                          className="flex size-7 items-center justify-center rounded-full border border-border bg-muted font-mono text-[11px] font-semibold text-foreground"
                        >
                          {task.assignee.initials}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Footer note inside preview */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                <span>
                  Showing {filteredTasks.length} of {SAMPLE_TASKS.length} sample
                  tasks
                </span>
                <span className="font-mono text-[11px]">
                  Target launch: Oct 30
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
