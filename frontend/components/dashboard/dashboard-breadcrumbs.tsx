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
  const currentSegment = segments[segments.length - 1] ?? "dashboard";
  const currentLabel =
    SEGMENT_LABELS[currentSegment] ??
    currentSegment.charAt(0).toUpperCase() + currentSegment.slice(1);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      <Link
        href="/dashboard"
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        Collabrix
      </Link>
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
