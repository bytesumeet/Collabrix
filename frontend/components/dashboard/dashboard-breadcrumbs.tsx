"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiArrowRightSLine } from "@remixicon/react";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Overview",
  projects: "My Projects",
  "my-tasks": "My Tasks",
  invitations: "Invitations",
  calendar: "Calendar",
  notifications: "Notifications",
  tasks: "Tasks",
  team: "Team Members",
  settings: "Settings",
};

export function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const isProjectDetail =
    segments.length >= 2 && segments[0] === "projects";
  const projectIdSegment = isProjectDetail ? segments[1] : null;
  const isProjectSubpage =
    segments.length === 3 &&
    segments[0] === "projects" &&
    (segments[2] === "tasks" ||
      segments[2] === "members" ||
      segments[2] === "invitations" ||
      segments[2] === "insights");
  const isTaskDetail =
    segments.length === 4 &&
    segments[0] === "projects" &&
    segments[2] === "tasks";
  const currentSegment = segments[segments.length - 1] ?? "dashboard";
  const currentLabel = isTaskDetail
    ? "Task Details"
    : isProjectSubpage
      ? segments[2] === "tasks"
        ? "Tasks"
        : segments[2] === "members"
          ? "Members"
          : segments[2] === "insights"
            ? "Insights"
            : "Invitations"
      : isProjectDetail
        ? "Project Details"
        : (SEGMENT_LABELS[currentSegment] ??
          currentSegment.charAt(0).toUpperCase() + currentSegment.slice(1));

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      <Link
        href="/dashboard"
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        Collabrix
      </Link>
      {isProjectDetail && (
        <>
          <RiArrowRightSLine
            className="size-4 text-muted-foreground/70"
            aria-hidden="true"
          />
          <Link
            href="/projects"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            My Projects
          </Link>
        </>
      )}
      {(isProjectSubpage || isTaskDetail) && projectIdSegment && (
        <>
          <RiArrowRightSLine
            className="size-4 text-muted-foreground/70"
            aria-hidden="true"
          />
          <Link
            href={`/projects/${projectIdSegment}`}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Project Details
          </Link>
        </>
      )}
      {isTaskDetail && projectIdSegment && (
        <>
          <RiArrowRightSLine
            className="size-4 text-muted-foreground/70"
            aria-hidden="true"
          />
          <Link
            href={`/projects/${projectIdSegment}/tasks`}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Tasks
          </Link>
        </>
      )}
      <RiArrowRightSLine
        className="size-4 text-muted-foreground/70"
        aria-hidden="true"
      />
      <span className="font-heading font-medium text-foreground">
        {currentLabel}
      </span>
    </nav>
  );
}
