"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiArrowRightSLine } from "@remixicon/react";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Overview",
  projects: "My Projects",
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
  const isProjectMembers =
    segments.length === 3 &&
    segments[0] === "projects" &&
    segments[2] === "members";
  const currentSegment = segments[segments.length - 1] ?? "dashboard";
  const currentLabel = isProjectMembers
    ? "Members"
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
      {isProjectMembers && projectIdSegment && (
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
