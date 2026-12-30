"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiLockLine,
  RiRefreshLine,
  RiSearchLine,
  RiSettings3Line,
  RiTaskLine,
  RiTeamLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import {
  PROJECT_ROLE_LABELS,
  PROJECT_STATUS_LABELS,
} from "@/components/projects/project-card";
import { ProjectHeader } from "@/components/projects/project-header";
import {
  ProjectNavigation,
  type ProjectTab,
} from "@/components/projects/project-navigation";
import { ProjectOverview } from "@/components/projects/project-overview";
import { ProjectTasksPreview } from "@/components/projects/project-tasks-preview";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProjectDetails, useProjectTasks } from "@/hooks/use-projects";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const VALID_TABS = new Set<ProjectTab>([
  "overview",
  "tasks",
  "members",
  "settings",
]);

function resolveTab(rawTab: string | null): ProjectTab {
  if (rawTab && VALID_TABS.has(rawTab as ProjectTab)) {
    return rawTab as ProjectTab;
  }
  return "overview";
}

function getInitials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "CL").toUpperCase();
}

export function ProjectDetailsView() {
  const params = useParams<{ projectId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const projectId =
    typeof params?.projectId === "string" ? params.projectId : null;
  const activeTab = resolveTab(searchParams.get("tab"));

  const { data: currentUser } = useCurrentUser();
  const projectQuery = useProjectDetails(projectId);
  const tasksQuery = useProjectTasks(projectId, projectQuery.isSuccess);

  React.useEffect(() => {
    if (
      projectQuery.error instanceof ApiClientError &&
      projectQuery.error.statusCode === 401
    ) {
      router.replace("/sign-in");
    }
  }, [projectQuery.error, router]);

  if (projectQuery.isPending) {
    return (
      <div className="space-y-6" aria-label="Loading project details">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card/70" />
        <div className="h-10 w-80 animate-pulse rounded-lg bg-muted/70" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/70 lg:col-span-7" />
          <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/70 lg:col-span-5" />
        </div>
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
              : "You do not have permission to view this project."}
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
        <div className="mt-5 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void projectQuery.refetch()}
            className="gap-1.5"
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Link
            href="/projects"
            className={buttonVariants({ variant: "ghost", size: "default" })}
          >
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const project = projectQuery.data;
  const currentUserRole = project.members.find(
    (member) => member.userId === currentUser?.id
  )?.role;

  return (
    <div className="space-y-6">
      <ProjectHeader
        project={project}
        currentUserRole={currentUserRole}
        onInviteClick={() => router.push(`/projects/${project.id}/members`)}
      />

      <ProjectNavigation projectId={project.id} activeTab={activeTab} />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
        >
          {activeTab === "overview" && (
            <ProjectOverview
              project={project}
              currentUserRole={currentUserRole}
              tasks={tasksQuery.data}
              tasksPending={tasksQuery.isPending}
              tasksError={tasksQuery.isError}
            />
          )}

          {activeTab === "tasks" && (
            <div className="space-y-4">
              <ProjectTasksPreview
                projectId={project.id}
                members={project.members}
                tasks={tasksQuery.data}
                isPending={tasksQuery.isPending}
                isError={tasksQuery.isError}
              />
              {tasksQuery.data && tasksQuery.data.length > 5 && (
                <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <RiTaskLine className="size-4 text-primary" />
                    <span>
                      Showing top 5 of {tasksQuery.data.length} tasks in this
                      project. Full task board coming in the Tasks module.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "members" && (
            <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
              <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <RiTeamLine className="size-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-heading text-base font-semibold text-card-foreground">
                    Project Members ({project.members.length})
                  </h2>
                </div>
              </div>

              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {project.members.map((member) => (
                  <li
                    key={member.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-secondary-foreground">
                        {getInitials(member.username)}
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        @{member.username}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                      {PROJECT_ROLE_LABELS[member.role]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeTab === "settings" && (
            <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
              <div className="flex items-center gap-2.5 border-b border-border/70 pb-4">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <RiSettings3Line className="size-4" aria-hidden="true" />
                </div>
                <h2 className="font-heading text-base font-semibold text-card-foreground">
                  Project Settings
                </h2>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <p className="text-muted-foreground">
                  Current status:{" "}
                  <span className="font-medium text-foreground">
                    {PROJECT_STATUS_LABELS[project.status]}
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {currentUserRole === "project_owner"
                    ? "As Project Owner, you can update or delete this project from the project actions menu."
                    : "Only the Project Owner can update project settings or delete this project."}
                </p>
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
