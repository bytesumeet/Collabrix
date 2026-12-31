"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiCalendarLine,
  RiCheckboxBlankCircleLine,
  RiCheckboxCircleFill,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiEditLine,
  RiHistoryLine,
  RiLockLine,
  RiRefreshLine,
  RiSearchLine,
  RiUserLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { DeleteTaskDialog } from "@/components/projects/tasks/delete-task-dialog";
import { EditTaskDialog } from "@/components/projects/tasks/edit-task-dialog";
import { TaskActivitySection } from "@/components/projects/tasks/task-activity-section";
import { TaskCommentsSection } from "@/components/projects/tasks/task-comments-section";
import { TaskSubmissionsSection } from "@/components/projects/tasks/task-submissions-section";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import {
  TASK_STATUS_LABEL_MAP,
  TaskStatusDropdown,
} from "@/components/projects/tasks/task-status-dropdown";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProjectDetails } from "@/hooks/use-projects";
import {
  useProjectTaskDetail,
  useTaskSubmissions,
} from "@/hooks/use-tasks";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

function formatDate(value: string | null, fallback = "Not set"): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function TaskDetailsView() {
  const params = useParams<{ projectId: string; taskId: string }>();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;
  const taskId = typeof params?.taskId === "string" ? params.taskId : null;

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const taskQuery = useProjectTaskDetail(
    projectId,
    taskId,
    projectQuery.isSuccess
  );
  const submissionsQuery = useTaskSubmissions(
    projectId,
    taskId,
    projectQuery.isSuccess
  );

  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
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
    const err = projectQuery.error ?? taskQuery.error;
    if (err instanceof ApiClientError && err.statusCode === 401) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, taskQuery.error, router]);

  if (projectQuery.isPending || (projectQuery.isSuccess && taskQuery.isPending)) {
    return (
      <div className="space-y-6" aria-label="Loading task details">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/70" />
      </div>
    );
  }

  const activeError = projectQuery.error ?? taskQuery.error;
  if (projectQuery.isError || taskQuery.isError || !projectQuery.data || !taskQuery.data) {
    const statusCode =
      activeError instanceof ApiClientError ? activeError.statusCode : 500;
    const backHref = projectId ? `/projects/${projectId}/tasks` : "/projects";
    const backLabel = projectId ? "Back to Project Tasks" : "Back to My Projects";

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
            {activeError instanceof ApiClientError
              ? activeError.message
              : "You do not have permission to view this task."}
          </p>
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>{backLabel}</span>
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
            Task Not Found
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {activeError instanceof ApiClientError
              ? activeError.message
              : "The requested task could not be found in this project."}
          </p>
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "mt-6 gap-2"
            )}
          >
            <RiArrowLeftLine className="size-4" aria-hidden="true" />
            <span>{backLabel}</span>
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
          Unable to load task
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {activeError instanceof Error
            ? activeError.message
            : "Something went wrong."}
        </p>
        <div className="mt-5 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void projectQuery.refetch();
              void taskQuery.refetch();
            }}
            className="gap-1.5"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Link
            href={backHref}
            className={buttonVariants({ variant: "ghost", size: "default" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  const project = projectQuery.data;
  const task = taskQuery.data;
  const currentUserRole = project.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;
  const canManageTask =
    currentUserRole === "project_owner" || currentUserRole === "project_admin";
  const canUpdateStatus =
    canManageTask ||
    (Boolean(currentUser?.id) && task.assignedTo === currentUser?.id);
  const latestSubmission = submissionsQuery.data?.[0] ?? null;
  const latestSubmissionStatus =
    latestSubmission?.reviewStatus ?? task.latestSubmissionStatus ?? null;
  const isCompletionBlocked =
    task.status !== "completed" && latestSubmissionStatus !== "approved";

  const memberMap = new Map(
    project.members.map((member) => [member.userId, member.username])
  );
  const assigneeUsername = task.assignedTo
    ? memberMap.get(task.assignedTo)
    : undefined;
  const creatorUsername = memberMap.get(task.createdBy);
  const assigneeRole = task.assignedTo
    ? project.members.find((member) => member.userId === task.assignedTo)?.role
    : undefined;
  const isCompleted = task.status === "completed";

  return (
    <div className="space-y-6">
      <ProjectHeader project={project} currentUserRole={currentUserRole} />

      <ProjectNavigation projectId={project.id} activeTab="tasks" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.id}/tasks`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <RiArrowLeftLine className="size-3.5" aria-hidden="true" />
          <span>Back to Project Tasks</span>
        </Link>

        {canManageTask && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="gap-1.5 text-xs"
            >
              <RiEditLine className="size-3.5" aria-hidden="true" />
              <span>Edit Task</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              className="gap-1.5 text-xs"
            >
              <RiDeleteBinLine className="size-3.5" aria-hidden="true" />
              <span>Delete Task</span>
            </Button>
          </div>
        )}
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

      {/* Task Details Card */}
      <motion.article
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
        className="rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-3">
            {isCompleted ? (
              <RiCheckboxCircleFill
                className="mt-1 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
            ) : (
              <RiCheckboxBlankCircleLine
                className="mt-1 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 space-y-2">
              <h2
                className={cn(
                  "font-heading text-xl font-semibold tracking-tight sm:text-2xl",
                  isCompleted
                    ? "text-muted-foreground line-through"
                    : "text-card-foreground"
                )}
              >
                {task.title}
              </h2>
              <p className="font-mono text-[11px] text-muted-foreground">
                Task ID: {task.id}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <TaskPriorityBadge priority={task.priority} />
            <TaskStatusDropdown
              projectId={project.id}
              taskId={task.id}
              status={task.status}
              canEdit={canUpdateStatus}
              latestSubmissionStatus={latestSubmissionStatus}
              onStatusUpdated={(nextStatus) =>
                setStatusNotice({
                  tone: "success",
                  text: `Task status updated to ${TASK_STATUS_LABEL_MAP[nextStatus]}.`,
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
        </div>

        {isCompletionBlocked && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-2.5 text-xs text-foreground">
            <span>
              {latestSubmissionStatus === "pending_review"
                ? "Work submission is pending review. Completion unlocks once a reviewer approves it."
                : latestSubmissionStatus === "changes_requested"
                  ? "Changes were requested on the submission. Resubmit and get approval before completing."
                  : "This task requires an approved work submission before it can be marked Completed."}
            </span>
            <a
              href="#work-submissions"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Go to Work Submissions
            </a>
          </div>
        )}

        {/* Description */}
        <div className="mt-6 space-y-2">
          <h3 className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Description
          </h3>
          <div className="rounded-xl border border-border/80 bg-background/60 p-4 text-sm leading-relaxed text-foreground">
            {task.description?.trim() ? (
              <p className="whitespace-pre-wrap">{task.description}</p>
            ) : (
              <p className="text-muted-foreground">
                No description provided for this task.
              </p>
            )}
          </div>
        </div>

        {/* Metadata Grid */}
        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-border/70 pt-6 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <RiUserLine className="size-3.5" aria-hidden="true" />
              <span>Assignee</span>
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-medium text-foreground">
              {assigneeUsername ? `@${assigneeUsername}` : "Unassigned"}
            </dd>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <RiCalendarLine className="size-3.5" aria-hidden="true" />
              <span>Due Date</span>
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-medium text-foreground">
              {formatDate(task.dueDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <RiCalendarLine className="size-3.5" aria-hidden="true" />
              <span>Created</span>
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-medium text-foreground">
              {formatDate(task.createdAt, "—")}
              {creatorUsername && (
                <span className="block text-[11px] font-normal text-muted-foreground">
                  by @{creatorUsername}
                </span>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
              <RiHistoryLine className="size-3.5" aria-hidden="true" />
              <span>Last Updated</span>
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-medium text-foreground">
              {formatDate(task.updatedAt, "—")}
            </dd>
          </div>
        </dl>
      </motion.article>

      {/* Work Submissions */}
      <TaskSubmissionsSection
        projectId={project.id}
        taskId={task.id}
        assignedTo={task.assignedTo}
        assigneeRole={assigneeRole}
        currentUserId={currentUser?.id}
        currentUserRole={currentUserRole}
        onNotify={(tone, text) => setStatusNotice({ tone, text })}
      />

      {/* Discussion & Activity History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TaskCommentsSection
            projectId={project.id}
            taskId={task.id}
            currentUserId={currentUser?.id}
            currentUserRole={currentUserRole}
            onNotify={(tone, text) => setStatusNotice({ tone, text })}
          />
        </div>
        <div className="lg:col-span-5">
          <TaskActivitySection
            projectId={project.id}
            taskId={task.id}
            members={project.members}
          />
        </div>
      </div>

      {canManageTask && (
        <>
          <EditTaskDialog
            key={`${task.id}-${task.updatedAt}`}
            projectId={project.id}
            projectDueDate={project.dueDate}
            task={task}
            members={project.members}
            latestSubmissionStatus={latestSubmissionStatus}
            open={editOpen}
            onOpenChange={setEditOpen}
            onUpdated={(updated) =>
              setStatusNotice({
                tone: "success",
                text: `Task "${updated.title}" updated successfully.`,
              })
            }
          />

          <DeleteTaskDialog
            projectId={project.id}
            task={task}
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            onDeleted={() => router.push(`/projects/${project.id}/tasks`)}
          />
        </>
      )}
    </div>
  );
}
