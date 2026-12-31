"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAddLine,
  RiAlertLine,
  RiArrowLeftLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiLayoutColumnLine,
  RiListCheck,
  RiLockLine,
  RiRefreshLine,
  RiSearchLine,
} from "@remixicon/react";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/landing/motion-primitives";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { CreateTaskDialog } from "@/components/projects/tasks/create-task-dialog";
import { TaskEmptyState } from "@/components/projects/tasks/task-empty-state";
import { TaskKanbanBoard } from "@/components/projects/tasks/task-kanban-board";
import { TaskList } from "@/components/projects/tasks/task-list";
import { TaskSkeleton } from "@/components/projects/tasks/task-skeleton";
import { TASK_STATUS_LABEL_MAP } from "@/components/projects/tasks/task-status-dropdown";
import { Button, buttonVariants } from "@/components/ui/button";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProjectDetails, useProjectTasks } from "@/hooks/use-projects";
import { useUpdateTaskStatus } from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import type { TaskPriority, TaskStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | TaskStatus;
type PriorityFilter = "all" | TaskPriority;
type AssigneeFilter = "all" | "unassigned" | string;
type TaskViewMode = "list" | "board";
type SortOption = "default" | "priority_desc" | "due_date_asc";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export function ProjectTasksPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const tasksQuery = useProjectTasks(projectId, projectQuery.isSuccess);
  const updateStatusMutation = useUpdateTaskStatus(projectId ?? "");

  const [viewMode, setViewMode] = React.useState<TaskViewMode>("list");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] =
    React.useState<PriorityFilter>("all");
  const [assigneeFilter, setAssigneeFilter] =
    React.useState<AssigneeFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortOption>("default");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [updatingTaskId, setUpdatingTaskId] = React.useState<string | null>(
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
    const err = projectQuery.error ?? tasksQuery.error;
    if (err instanceof ApiClientError && err.statusCode === 401) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, tasksQuery.error, router]);

  const filteredTasks = React.useMemo(() => {
    const tasks = tasksQuery.data ?? [];
    const normalized = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;
      const matchesAssignee =
        assigneeFilter === "all" ||
        (assigneeFilter === "unassigned"
          ? !task.assignedTo
          : task.assignedTo === assigneeFilter);
      const matchesSearch =
        !normalized ||
        task.title.toLowerCase().includes(normalized) ||
        (task.description?.toLowerCase().includes(normalized) ?? false);
      return (
        matchesStatus && matchesPriority && matchesAssignee && matchesSearch
      );
    });

    if (sortBy === "default") {
      return filtered;
    }

    const sorted = [...filtered];
    if (sortBy === "priority_desc") {
      sorted.sort(
        (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
      );
    } else if (sortBy === "due_date_asc") {
      sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    }
    return sorted;
  }, [
    tasksQuery.data,
    searchQuery,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    sortBy,
  ]);

  if (projectQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading project tasks page">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <div className="h-10 w-80 animate-pulse rounded-lg bg-muted/70" />
        <TaskSkeleton />
      </div>
    );
  }

  if (projectQuery.isError) {
    const err = projectQuery.error;
    const statusCode = err instanceof ApiClientError ? err.statusCode : 500;

    if (statusCode === 403) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RiLockLine className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
            Access Denied
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {err instanceof ApiClientError
              ? err.message
              : "You do not have permission to view tasks for this project."}
          </p>
          <Link
            href="/projects"
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </div>
      );
    }

    if (statusCode === 404 || statusCode === 400) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <RiSearchLine className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold text-card-foreground">
            Project Not Found
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {err instanceof ApiClientError
              ? err.message
              : "The requested project could not be found."}
          </p>
          <Link
            href="/projects"
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>Back to My Projects</span>
          </Link>
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 px-6 py-14 text-center"
      >
        <RiAlertLine className="size-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-lg font-semibold text-foreground">
          Unable to load project
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {err instanceof Error ? err.message : "Something went wrong."}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void projectQuery.refetch()}
          className="mt-5 gap-1.5"
        >
          <RiRefreshLine className="size-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  const project = projectQuery.data;
  const currentUserRole = project.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;
  const canCreate =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";
  const hasFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    assigneeFilter !== "all";
  const totalTasks = tasksQuery.data?.length ?? 0;

  const handleKanbanStatusChange = async (
    taskId: string,
    nextStatus: TaskStatus
  ) => {
    setUpdatingTaskId(taskId);
    setStatusNotice(null);
    try {
      await updateStatusMutation.mutateAsync({ taskId, status: nextStatus });
    } catch (error) {
      setStatusNotice({
        tone: "error",
        text:
          error instanceof ApiClientError
            ? error.message
            : "Failed to update task status. Changes were reverted.",
      });
    } finally {
      setUpdatingTaskId(null);
    }
  };

  return (
    <div className="space-y-6">
      <ProjectHeader
        project={project}
        currentUserRole={currentUserRole}
      />

      <ProjectNavigation projectId={project.id} activeTab="tasks" />

      {/* Tasks Header & Filters */}
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Project Tasks
              </h2>
              <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {totalTasks} {totalTasks === 1 ? "task" : "tasks"}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Track deliverables and assignments for{" "}
              <span className="font-medium text-foreground">
                {project.title}
              </span>
              .
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div
              role="group"
              aria-label="Task view mode"
              className="inline-flex rounded-lg border border-border bg-card p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  viewMode === "list"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <RiListCheck className="size-3.5" aria-hidden="true" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("board")}
                aria-pressed={viewMode === "board"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  viewMode === "board"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <RiLayoutColumnLine className="size-3.5" aria-hidden="true" />
                <span>Board</span>
              </button>
            </div>

            {canCreate && (
              <motion.div
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                className="shrink-0"
              >
                <Button
                  type="button"
                  size="default"
                  onClick={() => setCreateOpen(true)}
                  className="h-9 gap-2 px-3.5 text-xs font-medium shadow-xs"
                >
                  <RiAddLine className="size-4" aria-hidden="true" />
                  <span>Create Task</span>
                </Button>
              </motion.div>
            )}
          </div>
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
              aria-label="Search tasks"
              placeholder="Search tasks..."
              className="flex h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {STATUS_FILTERS.map((option) => {
                const isSelected = statusFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatusFilter(option.value)}
                    className={cn(
                      "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-primary/30 bg-primary/12 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="w-36">
              <SelectDropdown
                ariaLabel="Filter by priority"
                value={priorityFilter}
                onChange={(val) => setPriorityFilter(val as PriorityFilter)}
                className="h-8 rounded-lg border-border bg-card px-2.5 text-xs font-medium"
                options={[
                  { value: "all", label: "All Priorities" },
                  { value: "high", label: "High Priority" },
                  { value: "medium", label: "Medium Priority" },
                  { value: "low", label: "Low Priority" },
                ]}
              />
            </div>

            <div className="w-36">
              <SelectDropdown
                ariaLabel="Filter by assignee"
                value={assigneeFilter}
                onChange={setAssigneeFilter}
                className="h-8 rounded-lg border-border bg-card px-2.5 text-xs font-medium"
                options={[
                  { value: "all", label: "All Assignees" },
                  { value: "unassigned", label: "Unassigned" },
                  ...project.members.map((member) => ({
                    value: member.userId,
                    label: `@${member.username}`,
                  })),
                ]}
              />
            </div>

            <div className="w-44">
              <SelectDropdown
                ariaLabel="Sort tasks"
                value={sortBy}
                onChange={(val) => setSortBy(val as SortOption)}
                className="h-8 rounded-lg border-border bg-card px-2.5 text-xs font-medium"
                options={[
                  { value: "default", label: "Sort: Default" },
                  {
                    value: "priority_desc",
                    label: "Sort: Priority (High → Low)",
                  },
                  { value: "due_date_asc", label: "Sort: Due Date (Soonest)" },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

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
                <RiAlertLine
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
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
                : "Unable to load project tasks."}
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

      {tasksQuery.isPending ? (
        <TaskSkeleton />
      ) : !tasksQuery.isError && filteredTasks.length === 0 ? (
        <TaskEmptyState
          hasFilters={hasFilters}
          canCreate={canCreate}
          onCreateTask={() => setCreateOpen(true)}
          onClearFilters={() => {
            setSearchQuery("");
            setStatusFilter("all");
            setPriorityFilter("all");
            setAssigneeFilter("all");
          }}
        />
      ) : !tasksQuery.isError ? (
        viewMode === "board" ? (
          <TaskKanbanBoard
            tasks={filteredTasks}
            members={project.members}
            canEdit={canCreate}
            currentUserId={currentUser?.id}
            updatingTaskId={updatingTaskId}
            onStatusChange={(id, next) => void handleKanbanStatusChange(id, next)}
          />
        ) : (
          <TaskList
            tasks={filteredTasks}
            members={project.members}
            canEdit={canCreate}
            currentUserId={currentUser?.id}
            onStatusUpdated={(taskTitle, nextStatus) =>
              setStatusNotice({
                tone: "success",
                text: `Updated "${taskTitle}" to ${TASK_STATUS_LABEL_MAP[nextStatus]}.`,
              })
            }
            onStatusError={(message) =>
              setStatusNotice({
                tone: "error",
                text: message,
              })
            }
          />
        )
      ) : null}

      {canCreate && (
        <CreateTaskDialog
          projectId={project.id}
          projectTitle={project.title}
          projectDueDate={project.dueDate}
          members={project.members}
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreated={(title) =>
            setStatusNotice({
              tone: "success",
              text: `Task "${title}" created successfully.`,
            })
          }
        />
      )}
    </div>
  );
}
