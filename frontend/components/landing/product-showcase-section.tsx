"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAddLine,
  RiCalendarLine,
  RiChat3Line,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiCheckDoubleLine,
  RiDashboardLine,
  RiEditLine,
  RiErrorWarningLine,
  RiEyeLine,
  RiFolder3Line,
  RiFolderOpenLine,
  RiHistoryLine,
  RiLockLine,
  RiNotification3Line,
  RiProgress3Line,
  RiSearchLine,
  RiSettings3Line,
  RiSideBarLine,
  RiSunLine,
  RiTaskLine,
  RiTeamLine,
  RiTimeLine,
  RiUserAddLine,
} from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import {
  EASE_OUT_EXPO,
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
} from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

type PreviewView = "overview" | "project";
type TaskFilter = "All" | "To Do" | "In Progress" | "Completed";
type SampleReviewStatus = "pending_review" | "changes_requested" | "approved";

interface SampleTask {
  id: string;
  title: string;
  status: Exclude<TaskFilter, "All">;
  priority: "High" | "Medium" | "Low";
  assignee: string;
  dueDate: string;
  submissionStatus: SampleReviewStatus;
}

const SAMPLE_MEMBERS = [
  { initials: "AR", username: "aarav", role: "Project Owner" as const },
  { initials: "ML", username: "maya", role: "Project Admin" as const },
  { initials: "DK", username: "devon", role: "Member" as const },
  { initials: "SP", username: "sara", role: "Member" as const },
];

const SAMPLE_PROJECTS = [
  {
    id: "p1",
    title: "Collabrix v1.0",
    description: "Core workspace, task review gating, and real-time updates.",
    status: "Planning",
    role: "Project Owner",
  },
  {
    id: "p2",
    title: "Q1 Release",
    description: "Onboarding invitations and member role permissions.",
    status: "On Hold",
    role: "Project Admin",
  },
];

const SAMPLE_ACTIVITY = [
  {
    id: "a1",
    actor: "@aarav",
    action: "approved submission on",
    target: '"Auth session refresh"',
    project: "Collabrix v1.0",
    time: "4m ago",
    icon: RiCheckDoubleLine,
  },
  {
    id: "a2",
    actor: "@maya",
    action: "submitted work for",
    target: '"Role-based invite flow"',
    project: "Collabrix v1.0",
    time: "18m ago",
    icon: RiProgress3Line,
  },
  {
    id: "a3",
    actor: "@devon",
    action: "commented on",
    target: '"Task status filters"',
    project: "Q1 Release",
    time: "1h ago",
    icon: RiChat3Line,
  },
];

const SAMPLE_TASKS: SampleTask[] = [
  {
    id: "t1",
    title: "Implement cookie-based session refresh",
    status: "Completed",
    priority: "High",
    assignee: "@maya",
    dueDate: "Dec 30, 2026",
    submissionStatus: "approved",
  },
  {
    id: "t2",
    title: "Add project invitation acceptance flow",
    status: "In Progress",
    priority: "High",
    assignee: "@devon",
    dueDate: "Jan 04, 2027",
    submissionStatus: "pending_review",
  },
  {
    id: "t3",
    title: "Refine task list client-side filtering",
    status: "To Do",
    priority: "Medium",
    assignee: "@sara",
    dueDate: "Jan 08, 2027",
    submissionStatus: "changes_requested",
  },
];

const STATUS_TABS: TaskFilter[] = ["All", "To Do", "In Progress", "Completed"];

export function ProductShowcaseSection() {
  const [activeView, setActiveView] = React.useState<PreviewView>("overview");
  const [activeFilter, setActiveFilter] = React.useState<TaskFilter>("All");
  const [reviewState, setReviewState] =
    React.useState<SampleReviewStatus>("approved");
  const [showNotifications, setShowNotifications] = React.useState(false);

  const filteredTasks = React.useMemo(() => {
    if (activeFilter === "All") return SAMPLE_TASKS;
    return SAMPLE_TASKS.filter((task) => task.status === activeFilter);
  }, [activeFilter]);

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
              The actual Collabrix workspace, built for clarity.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Explore a live interactive preview of the dashboard overview,
              project tasks, role-based members, notifications, and written work
              submissions.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-muted/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground md:self-auto">
            <RiEyeLine className="size-3.5 text-primary" aria-hidden="true" />
            <span>Interactive Preview · Sample Data</span>
          </div>
        </FadeUp>

        {/* Authentic Miniature App Shell */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="mt-10 overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
        >
          {/* App Shell Grid: Sidebar + Right Pane */}
          <div className="grid lg:grid-cols-12">
            {/* Miniature Sidebar */}
            <aside className="hidden border-r border-border bg-card/60 lg:col-span-3 lg:flex lg:flex-col">
              <div className="flex h-14 items-center border-b border-border/70 px-4">
                <CollabrixLogo />
              </div>

              <div className="flex-1 space-y-1 p-3">
                <button
                  type="button"
                  onClick={() => setActiveView("overview")}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    activeView === "overview"
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <RiDashboardLine className="size-4 shrink-0" />
                  <span>Overview</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView("project")}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    activeView === "project"
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <RiFolder3Line className="size-4 shrink-0" />
                  <span>My Projects</span>
                </button>

                <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground">
                  <RiTaskLine className="size-4 shrink-0" />
                  <span>My Tasks</span>
                </div>

                <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground">
                  <RiTeamLine className="size-4 shrink-0" />
                  <span>Team Members</span>
                </div>

                <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground">
                  <RiSettings3Line className="size-4 shrink-0" />
                  <span>Settings</span>
                </div>

                {/* Projects Section */}
                <div className="pt-4">
                  <div className="space-y-2 border-t border-border/70 pt-3">
                    <div className="flex items-center justify-between px-2">
                      <span className="font-mono text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                        Projects
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {SAMPLE_PROJECTS.length}
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {SAMPLE_PROJECTS.map((proj) => (
                        <li key={proj.id}>
                          <button
                            type="button"
                            onClick={() => setActiveView("project")}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
                          >
                            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                            <span className="truncate">{proj.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Pane: Top Header + Main Content */}
            <div className="flex min-w-0 flex-col lg:col-span-9">
              {/* Top Header Bar */}
              <div className="relative flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-background/85 px-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5 text-xs">
                  <RiSideBarLine
                    className="hidden size-4 text-muted-foreground lg:block"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-muted-foreground">
                    Collabrix
                  </span>
                  <span className="text-muted-foreground">/</span>
                  <span className="truncate font-medium text-foreground">
                    {activeView === "overview"
                      ? "Overview"
                      : "Projects / Collabrix v1.0"}
                  </span>
                </div>

                {/* Mobile View Switcher */}
                <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[11px] lg:hidden">
                  <button
                    type="button"
                    onClick={() => setActiveView("overview")}
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      activeView === "overview"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground"
                    )}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView("project")}
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      activeView === "project"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground"
                    )}
                  >
                    Project
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Search trigger */}
                  <div className="hidden items-center justify-between gap-2 rounded-lg border border-border bg-card/80 px-2.5 py-1 text-[11px] text-muted-foreground sm:flex sm:w-44">
                    <span className="flex items-center gap-1.5">
                      <RiSearchLine className="size-3.5" aria-hidden="true" />
                      <span>Search workspace...</span>
                    </span>
                    <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[9px]">
                      Ctrl+K
                    </kbd>
                  </div>

                  {/* Notification Bell */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowNotifications((prev) => !prev)}
                      aria-label="Toggle sample notifications"
                      className="relative flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <RiNotification3Line
                        className="size-4"
                        aria-hidden="true"
                      />
                      <span className="absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9px] font-semibold text-primary-foreground">
                        2
                      </span>
                    </button>

                    {showNotifications && (
                      <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-border bg-popover p-3 text-left text-xs shadow-lg">
                        <p className="font-heading font-semibold text-foreground">
                          Notifications (Sample)
                        </p>
                        <ul className="mt-2 space-y-2 border-t border-border/60 pt-2">
                          <li className="rounded-lg bg-primary/[0.06] p-2">
                            <p className="font-medium text-foreground">
                              Review Required: Work Submitted
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              @maya submitted work for &ldquo;Auth refresh&rdquo;.
                            </p>
                          </li>
                          <li className="rounded-lg p-2">
                            <p className="font-medium text-foreground">
                              Submission Approved
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              @aarav approved your submission.
                            </p>
                          </li>
                        </ul>
                      </div>
                    )}
                  </div>

                  <span className="hidden size-8 items-center justify-center rounded-lg text-muted-foreground sm:inline-flex">
                    <RiSunLine className="size-4" aria-hidden="true" />
                  </span>

                  <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary/15 font-mono text-[9px] font-semibold text-primary">
                      AR
                    </span>
                    <span className="hidden sm:inline">aarav</span>
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  {activeView === "overview" ? (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      className="space-y-6"
                    >
                      {/* Welcome Header */}
                      <div className="flex flex-col justify-between gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="font-mono text-[10px] font-medium tracking-wider text-primary uppercase">
                            Workspace Overview
                          </p>
                          <h3 className="mt-0.5 font-heading text-xl font-semibold text-foreground">
                            Welcome back, aarav
                          </h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Track your projects, stay on top of assigned tasks,
                            and keep your team moving forward.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveView("project")}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90 sm:self-auto"
                        >
                          <RiAddLine className="size-3.5" aria-hidden="true" />
                          <span>Create Project</span>
                        </button>
                      </div>

                      {/* 4 Stat Cards */}
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                          {
                            label: "Total Projects",
                            value: "2",
                            icon: RiFolder3Line,
                          },
                          {
                            label: "Active Projects",
                            value: "2",
                            icon: RiFolderOpenLine,
                          },
                          {
                            label: "Assigned Tasks",
                            value: "3",
                            icon: RiTaskLine,
                          },
                          {
                            label: "Completed Tasks",
                            value: "1",
                            icon: RiCheckboxCircleFill,
                          },
                        ].map((stat) => {
                          const Icon = stat.icon;
                          return (
                            <div
                              key={stat.label}
                              className="rounded-xl border border-border bg-card p-3.5 shadow-2xs"
                            >
                              <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-[11px] font-medium">
                                  {stat.label}
                                </span>
                                <Icon className="size-3.5 text-primary" />
                              </div>
                              <p className="mt-2 font-heading text-xl font-semibold text-card-foreground">
                                {stat.value}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {/* My Projects + Recent Activity */}
                      <div className="grid gap-4 lg:grid-cols-12">
                        {/* My Projects */}
                        <div className="rounded-xl border border-border bg-card p-4 lg:col-span-7">
                          <div className="flex items-center justify-between border-b border-border/70 pb-3">
                            <div className="flex items-center gap-2">
                              <RiFolder3Line className="size-4 text-primary" />
                              <span className="font-heading text-sm font-semibold text-card-foreground">
                                My Projects
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              2 total
                            </span>
                          </div>

                          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                            {SAMPLE_PROJECTS.map((proj) => (
                              <button
                                key={proj.id}
                                type="button"
                                onClick={() => setActiveView("project")}
                                className="rounded-xl border border-border/80 bg-background/60 p-3 text-left transition-colors hover:border-primary/40"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-heading text-xs font-semibold text-foreground">
                                    {proj.title}
                                  </span>
                                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                                    {proj.status}
                                  </span>
                                </div>
                                <p className="mt-1.5 line-clamp-2 text-[11px] text-muted-foreground">
                                  {proj.description}
                                </p>
                                <div className="mt-2.5 flex items-center justify-between text-[10px]">
                                  <span className="rounded border border-border px-1.5 py-0.5 font-mono text-muted-foreground">
                                    {proj.role}
                                  </span>
                                  <span className="font-medium text-primary">
                                    View project →
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="rounded-xl border border-border bg-card p-4 lg:col-span-5">
                          <div className="flex items-center justify-between border-b border-border/70 pb-3">
                            <div className="flex items-center gap-2">
                              <RiHistoryLine className="size-4 text-primary" />
                              <span className="font-heading text-sm font-semibold text-card-foreground">
                                Recent Activity
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              3 events
                            </span>
                          </div>

                          <ul className="mt-3 space-y-2">
                            {SAMPLE_ACTIVITY.map((item) => {
                              const Icon = item.icon;
                              return (
                                <li
                                  key={item.id}
                                  className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-background/60 p-2.5 text-[11px]"
                                >
                                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                                    <Icon className="size-3.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-foreground">
                                      <span className="font-mono font-semibold">
                                        {item.actor}
                                      </span>{" "}
                                      <span className="text-muted-foreground">
                                        {item.action}
                                      </span>{" "}
                                      <span className="font-medium">
                                        {item.target}
                                      </span>
                                    </p>
                                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                                      {item.project} · {item.time}
                                    </p>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="project"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      className="space-y-5"
                    >
                      {/* Project Header */}
                      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-heading text-base font-semibold text-card-foreground">
                              Collabrix v1.0
                            </span>
                            <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                              Planning
                            </span>
                            <span className="rounded border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                              Role: Project Owner
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Core workspace, task review gating, and real-time
                            updates.
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground">
                            <RiEditLine className="size-3.5" />
                            <span>Edit Project</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground">
                            <RiUserAddLine className="size-3.5" />
                            <span>Invite Members</span>
                          </span>
                        </div>
                      </div>

                      {/* Tasks + Work Submission Preview */}
                      <div className="grid gap-4 lg:grid-cols-12">
                        {/* Task List */}
                        <div className="rounded-xl border border-border bg-card p-4 lg:col-span-7">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                            <span className="font-heading text-sm font-semibold text-card-foreground">
                              Project Tasks
                            </span>
                            <div
                              role="tablist"
                              aria-label="Filter sample tasks"
                              className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[10px]"
                            >
                              {STATUS_TABS.map((tab) => (
                                <button
                                  key={tab}
                                  type="button"
                                  role="tab"
                                  aria-selected={activeFilter === tab}
                                  onClick={() => setActiveFilter(tab)}
                                  className={cn(
                                    "rounded-md px-2 py-1 font-medium transition-colors",
                                    activeFilter === tab
                                      ? "bg-background text-foreground shadow-2xs"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {tab}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 space-y-2">
                            {filteredTasks.map((task) => (
                              <div
                                key={task.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/60 p-2.5 text-xs"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  {task.status === "Completed" ? (
                                    <RiCheckboxCircleFill className="size-4 shrink-0 text-primary" />
                                  ) : (
                                    <RiCheckboxBlankCircleLine className="size-4 shrink-0 text-muted-foreground" />
                                  )}
                                  <div className="min-w-0">
                                    <p
                                      className={cn(
                                        "truncate font-medium",
                                        task.status === "Completed"
                                          ? "text-muted-foreground line-through"
                                          : "text-foreground"
                                      )}
                                    >
                                      {task.title}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
                                      <span>{task.assignee}</span>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-1">
                                        <RiCalendarLine className="size-3" />
                                        {task.dueDate}
                                      </span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {task.priority}
                                  </span>
                                  <span
                                    className={cn(
                                      "rounded px-1.5 py-0.5 text-[10px] font-medium",
                                      task.status === "Completed"
                                        ? "bg-primary/12 text-primary"
                                        : "bg-secondary text-secondary-foreground"
                                    )}
                                  >
                                    {task.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Project Members (Real 3 roles only) */}
                          <div className="mt-4 border-t border-border/70 pt-3">
                            <p className="font-mono text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                              Project Members &amp; Invitations
                            </p>
                            <div className="mt-2 grid grid-cols-2 gap-2">
                              {SAMPLE_MEMBERS.map((member) => (
                                <div
                                  key={member.username}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/60 px-2.5 py-1.5 text-[11px]"
                                >
                                  <span className="truncate font-mono font-medium text-foreground">
                                    @{member.username}
                                  </span>
                                  <span className="shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">
                                    {member.role}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Written Work Submission & Review Details */}
                        <div className="rounded-xl border border-border bg-card p-4 lg:col-span-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                            <span className="font-heading text-sm font-semibold text-card-foreground">
                              Work Submissions
                            </span>
                            <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[10px]">
                              {(
                                [
                                  { id: "pending_review", label: "Pending" },
                                  { id: "changes_requested", label: "Changes" },
                                  { id: "approved", label: "Approved" },
                                ] as const
                              ).map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setReviewState(tab.id)}
                                  className={cn(
                                    "rounded-md px-2 py-0.5 font-medium transition-colors",
                                    reviewState === tab.id
                                      ? "bg-background text-foreground shadow-2xs"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 space-y-3">
                            <div className="rounded-lg border border-border/80 bg-background/60 p-3 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] font-semibold text-foreground">
                                  @maya · Submitted Dec 30, 2026
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                                    reviewState === "pending_review" &&
                                      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
                                    reviewState === "changes_requested" &&
                                      "border-destructive/30 bg-destructive/10 text-destructive",
                                    reviewState === "approved" &&
                                      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  )}
                                >
                                  {reviewState === "pending_review" && (
                                    <>
                                      <RiTimeLine className="size-3" />
                                      <span>Pending Review</span>
                                    </>
                                  )}
                                  {reviewState === "changes_requested" && (
                                    <>
                                      <RiErrorWarningLine className="size-3" />
                                      <span>Changes Requested</span>
                                    </>
                                  )}
                                  {reviewState === "approved" && (
                                    <>
                                      <RiCheckDoubleLine className="size-3" />
                                      <span>Approved</span>
                                    </>
                                  )}
                                </span>
                              </div>

                              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                                Implemented HTTP-only cookie refresh flow and
                                single-flight retry logic with integration tests.
                              </p>

                              {reviewState !== "pending_review" && (
                                <div className="mt-2.5 rounded-lg border border-border/70 bg-muted/40 p-2.5 text-[11px]">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">
                                      Review Details
                                    </span>
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                      @aarav · Project Owner
                                    </span>
                                  </div>
                                  <p className="mt-1 text-muted-foreground">
                                    {reviewState === "changes_requested"
                                      ? "Feedback: Add expired refresh-token test coverage."
                                      : "Feedback: Verified edge cases. Nice work!"}
                                  </p>
                                </div>
                              )}
                            </div>

                            <motion.div
                              whileHover={{ scale: 1.01 }}
                              transition={SPRING_SNAPPY}
                              className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-[11px]"
                            >
                              <span className="text-muted-foreground">
                                Task Completion Status
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 font-mono font-medium",
                                  reviewState === "approved"
                                    ? "text-primary"
                                    : "text-muted-foreground"
                                )}
                              >
                                {reviewState === "approved" ? (
                                  <>
                                    <RiCheckboxCircleFill className="size-3.5" />
                                    <span>Unlocked</span>
                                  </>
                                ) : (
                                  <>
                                    <RiLockLine className="size-3.5" />
                                    <span>Requires Approval</span>
                                  </>
                                )}
                              </span>
                            </motion.div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
