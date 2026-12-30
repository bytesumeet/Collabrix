"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  RiBarChartBoxLine,
  RiDashboardLine,
  RiMailSendLine,
  RiSettings3Line,
  RiTaskLine,
  RiTeamLine,
} from "@remixicon/react";
import { SPRING_SNAPPY } from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

export type ProjectTab =
  | "overview"
  | "tasks"
  | "members"
  | "invitations"
  | "insights"
  | "settings";

interface ProjectNavigationProps {
  projectId: string;
  activeTab: ProjectTab;
}

const PROJECT_TABS: {
  id: ProjectTab;
  label: string;
  icon: typeof RiDashboardLine;
}[] = [
  { id: "overview", label: "Overview", icon: RiDashboardLine },
  { id: "tasks", label: "Tasks", icon: RiTaskLine },
  { id: "members", label: "Members", icon: RiTeamLine },
  { id: "invitations", label: "Invitations", icon: RiMailSendLine },
  { id: "insights", label: "Insights", icon: RiBarChartBoxLine },
  { id: "settings", label: "Settings", icon: RiSettings3Line },
];

export function ProjectNavigation({
  projectId,
  activeTab,
}: ProjectNavigationProps) {
  return (
    <nav
      aria-label="Project sections"
      className="flex items-center gap-1 overflow-x-auto border-b border-border/70 pb-px"
    >
      {PROJECT_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const href =
          tab.id === "overview"
            ? `/projects/${projectId}`
            : tab.id === "tasks" ||
                tab.id === "members" ||
                tab.id === "invitations" ||
                tab.id === "insights"
              ? `/projects/${projectId}/${tab.id}`
              : `/projects/${projectId}?tab=${tab.id}`;

        return (
          <Link
            key={tab.id}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon
              className={cn("size-4", isActive && "text-primary")}
              aria-hidden="true"
            />
            <span>{tab.label}</span>
            {isActive && (
              <motion.span
                layoutId="project-nav-pill"
                transition={SPRING_SNAPPY}
                className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-primary"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
