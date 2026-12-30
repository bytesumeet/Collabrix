"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowRightLine,
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiFolder3Line,
  RiProgress3Line,
  RiRefreshLine,
  RiSearchLine,
  RiTaskLine,
  RiTimeLine,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { TaskSkeleton } from "@/components/projects/tasks/task-skeleton";
import {
  TASK_STATUS_LABEL_MAP,
  TaskStatusDropdown,
} from "@/components/projects/tasks/task-status-dropdown";
import { Button } from "@/components/ui/button";
import { useProjects } from "@/hooks/use-projects";
import { useMyTasks } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import type {
  ProjectTaskItem,
  TaskPriority,
  UserProjectItem,
} from "@/types/dashboard";
import { cn } from "@/lib/utils";

type SectionTab = "all" | "todo" | "in_progress" | "completed" | "overdue";
type PriorityFilter = "all" | TaskPriority;
type SortOption = "default" | "due_date_asc" | "created_asc";

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function isTaskOverdue(task: ProjectTaskItem, nowMs: number): boolean {
  if (task.status === "completed" || !task.dueDate) return false;
  const dueMs = new Date(task.dueDate).getTime();
  return !Number.isNaN(dueMs) && dueMs < nowMs;
}

export function MyTasksView() {
  const router = useRouter();
  const tasksQuery = useMyTasks();
  const projectsQuery = useProjects();

  const [activeTab, setActiveTab] = React.useState<SectionTab>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [projectFilter, setProjectFilter] = React.useState<string>("all");
  const [priorityFilter, setPriorityFilter] =
    React.useState<PriorityFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortOption>("default");
  const [nowMs] = React.useState(() => Date.now());
  const [openMenuTaskId, setOpenMenuTaskId] = React.useState<string | null>(
    null
  );
  const [statusNotice, setStatusNotice] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => {
      setStatusNotice(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  React.useEffect(() => {
    if (
      tasksQuery.error instanceof ApiClientError &&
      tasksQuery.error.statusCode === 401
    ) {
      router.replace("/sign-in");
    }
  }, [tasksQuery.error, router]);

  const projectMap = React.useMemo(() => {
    const map = new Map<string, UserProjectItem>();
    for (const project of projectsQuery.data ?? []) {
      map.set(project.id, project);
    }
    return map;
  }, [projectsQuery.data]);

  const counts = React.useMemo(() => {
    const tasks = tasksQuery.data ?? [];
    let todo = 0;
    let inProgress = 0;
    let completed = 0;
    let overdue = 0;

    for (const task of tasks) {
      if (task.status === "todo") todo += 1;
      else if (task.status === "in_progress") inProgress += 1;
      else if (task.status === "completed") completed += 1;

      if (isTaskOverdue(task, nowMs)) overdue += 1;
    }

    return {
      all: tasks.length,
      todo,
      inProgress,
      completed,
      overdue,
    };
  }, [tasksQuery.data, nowMs]);

  const filteredTasks = React.useMemo(() => {
    const tasks = tasksQuery.data ?? [];
    const normalized = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "overdue"
          ? isTaskOverdue(task, nowMs)
          : task.status === activeTab);

      const matchesProject =
        projectFilter === "all" || task.projectId === projectFilter;

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      const matchesSearch =
        !normalized || task.title.toLowerCase().includes(normalized);

      return matchesTab && matchesProject && matchesPriority && matchesSearch;
    });

    if (sortBy === "default") {
      return filtered;
    }

    const sorted = [...filtered];
    if (sortBy === "due_date_asc") {
      sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    } else if (sortBy === "created_asc") {
      sorted.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }

    return sorted;
  }, [
    tasksQuery.data,
    activeTab,
    projectFilter,
    priorityFilter,
    searchQuery,
    sortBy,
    nowMs,
  ]);

  const hasFilters =
    activeTab !== "all" ||
    searchQuery.trim().length > 0 ||
    projectFilter !== "all" ||
    priorityFilter !== "all";

  const summaryCards: {
    id: SectionTab;
    label: string;
    value: number;
    icon: typeof RiTaskLine;
  }[] = [
    { id: "all", label: "All Tasks", value: counts.all, icon: RiTaskLine },
    {
      id: "todo",
      label: "To Do",
      value: counts.todo,
      icon: RiCheckboxBlankCircleLine,
    },
    {
      id: "in_progress",
      label: "In Progress",
      value: counts.inProgress,
      icon: RiProgress3Line,
    },
    {
      id: "completed",
      label: "Completed",
      value: counts.completed,
      icon: RiCheckboxCircleFill,
    },
    {
      id: "overdue",
      label: "Overdue",
      value: counts.overdue,
      icon: RiTimeLine,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border/70 pb-5">
        <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
          Personal Workspace
        </p>
        <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          My Tasks
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          View and manage all tasks assigned to you across your Collabrix
          projects.
        </p>
      </div>

      {/* Summary Cards */}
      <motion.section
        aria-label="Task summary counts"
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = activeTab === card.id;
          return (
            <motion.button
              key={card.id}
              type="button"
              variants={fadeUpVariants}
              whileHover={{ y: -2 }}
              transition={SPRING_SNAPPY}
              onClick={() => setActiveTab(card.id)}
              className={cn(
                "rounded-2xl border bg-card p-4 text-left shadow-2xs transition-colors",
                isSelected
                  ? "border-primary/40 bg-primary/5"
                  : "border-border hover:border-primary/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </span>
                <Icon
                  className={cn(
                    "size-4",
                    card.id === "overdue" && card.value > 0
                      ? "text-destructive"
                      : isSelected
                        ? "text-primary"
                        : "text-muted-foreground"
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5">
                {tasksQuery.isPending ? (
                  <div className="h-7 w-10 animate-pulse rounded bg-muted" />
                ) : (
                  <p className="font-heading text-2xl font-semibold tracking-tight text-card-foreground">
                    {card.value}
                  </p>
                )}
              </div>
            </motion.button>
          );
        })}
      </motion.section>

      {/* Tabs + Filters */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Task sections"
          className="flex items-center gap-1 overflow-x-auto border-b border-border/70 pb-px"
        >
          {summaryCards.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-2 px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {tab.value}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="my-tasks-tab-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="relative flex-1 md:max-w-xs">
            <RiSearchLine
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search assigned tasks"
              placeholder="Search by task title..."
              className="flex h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">All Projects</option>
              {(projectsQuery.data ?? []).map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as PriorityFilter)
              }
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="default">Sort: Newest First</option>
              <option value="due_date_asc">Sort: Due Date (Soonest)</option>
              <option value="created_asc">Sort: Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Status Notification Banner */}
      <AnimatePresence>
        {statusNotice && (
          <motion.div
            role={statusNotice.tone === "error" ? "alert" : "status"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs",
              statusNotice.tone === "success"
                ? "border-primary/30 bg-primary/10 text-foreground"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            )}
          >
            <div className="flex items-center gap-2">
              {statusNotice.tone === "success" ? (
                <RiCheckboxCircleLine
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusNotice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RiCloseLine className="size-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State */}
      {tasksQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {tasksQuery.error instanceof ApiClientError
                ? tasksQuery.error.message
                : "Unable to load your assigned tasks."}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void tasksQuery.refetch()}
            className="gap-1.5 border-destructive/30 bg-background text-foreground hover:bg-muted"
          >
            <RiRefreshLine className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Task List */}
      {tasksQuery.isPending ? (
        <TaskSkeleton rows={4} />
      ) : !tasksQuery.isError && filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <RiTaskLine className="size-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-base font-semibold text-foreground">
            {hasFilters ? "No matching tasks" : "No assigned tasks"}
          </h2>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
            {hasFilters
              ? "No tasks match your current section, search, or filter selections."
              : "Tasks assigned to you across your projects will appear here."}
          </p>
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => {
                setActiveTab("all");
                setSearchQuery("");
                setProjectFilter("all");
                setPriorityFilter("all");
              }}
              className="mt-5"
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : !tasksQuery.isError ? (
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {filteredTasks.map((task) => {
            const project = projectMap.get(task.projectId);
            const canEdit =
              project?.role === "project_owner" ||
              project?.role === "project_admin";
            const isCompleted = task.status === "completed";
            const dueFormatted = formatDate(task.dueDate);
            const createdFormatted = formatDate(task.createdAt);
            const isMenuOpen = openMenuTaskId === task.id;

            return (
              <motion.article
                key={task.id}
                variants={fadeUpVariants}
                whileHover={{ y: -1.5 }}
                transition={SPRING_SNAPPY}
                className={cn(
                  "relative flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-xs sm:flex-row sm:items-center sm:p-5",
                  isMenuOpen ? "z-30" : "z-0"
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  {isCompleted ? (
                    <RiCheckboxCircleFill
                      className="mt-0.5 size-4.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <RiCheckboxBlankCircleLine
                      className="mt-0.5 size-4.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}

                  <div className="min-w-0 space-y-1.5">
                    <Link
                      href={`/projects/${task.projectId}/tasks/${task.id}`}
                      className="group/title inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <h3
                        className={cn(
                          "font-heading text-sm font-semibold transition-colors group-hover/title:text-primary sm:text-base",
                          isCompleted
                            ? "text-muted-foreground line-through"
                            : "text-card-foreground"
                        )}
                      >
                        {task.title}
                      </h3>
                      <RiArrowRightLine
                        className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover/title:translate-x-0.5 group-hover/title:text-primary group-hover/title:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {project ? (
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          <RiFolder3Line
                            className="size-3 text-primary"
                            aria-hidden="true"
                          />
                          <span>{project.title}</span>
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                          <RiFolder3Line className="size-3" aria-hidden="true" />
                          <span>Project unavailable</span>
                        </span>
                      )}

                      {dueFormatted && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <RiCalendarLine
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span>Due {dueFormatted}</span>
                        </span>
                      )}

                      {createdFormatted && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <span>Created {createdFormatted}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <TaskPriorityBadge priority={task.priority} />
                  <TaskStatusDropdown
                    projectId={task.projectId}
                    taskId={task.id}
                    status={task.status}
                    canEdit={canEdit}
                    latestSubmissionStatus={task.latestSubmissionStatus}
                    onOpenChange={(open) =>
                      setOpenMenuTaskId(open ? task.id : null)
                    }
                    onStatusUpdated={(nextStatus) =>
                      setStatusNotice({
                        tone: "success",
                        text: `Updated "${task.title}" to ${TASK_STATUS_LABEL_MAP[nextStatus]}.`,
                      })
                    }
                    onStatusError={(message) =>
                      setStatusNotice({
                        tone: "error",
                        text: message,
                      })
                    }
                  />
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      ) : null}
    </div>
  );
}
