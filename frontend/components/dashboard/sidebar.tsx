"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  RiCalendarLine,
  RiDashboardLine,
  RiFolder3Line,
  RiMailLine,
  RiSettings3Line,
  RiTaskLine,
} from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/landing/motion-primitives";
import { useUserProjects } from "@/hooks/use-dashboard";
import { useMyPendingInvitations } from "@/hooks/use-invitations";
import { cn } from "@/lib/utils";

export const DASHBOARD_NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: RiDashboardLine },
  { label: "My Projects", href: "/projects", icon: RiFolder3Line },
  { label: "My Tasks", href: "/my-tasks", icon: RiTaskLine },
  { label: "Invitations", href: "/invitations", icon: RiMailLine },
  { label: "Calendar", href: "/calendar", icon: RiCalendarLine },
  { label: "Settings", href: "/settings", icon: RiSettings3Line },
] as const;

interface DashboardSidebarProps {
  collapsed: boolean;
}

export function DashboardSidebar({ collapsed }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { data: projects, isPending, isError } = useUserProjects();
  const { data: pendingInvitations } = useMyPendingInvitations();
  const pendingInvitationsCount = pendingInvitations?.length ?? 0;

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 248 }}
      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
      aria-label="Dashboard sidebar"
      className="hidden h-full shrink-0 flex-col border-r border-border bg-card/60 lg:flex"
    >
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-border/70 px-4",
          collapsed ? "justify-center" : "justify-start"
        )}
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Collabrix dashboard"
        >
          <CollabrixLogo showWordmark={!collapsed} />
        </Link>
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-1 overflow-y-auto overscroll-none p-3"
      >
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            (item.href === "/dashboard" && pathname === "/dashboard") ||
            (item.href === "/projects" && pathname.startsWith("/projects")) ||
            (item.href === "/my-tasks" && pathname.startsWith("/my-tasks")) ||
            (item.href === "/invitations" && pathname === "/invitations") ||
            (item.href === "/calendar" && pathname.startsWith("/calendar")) ||
            (item.href === "/settings" && pathname.startsWith("/settings"));
          const showBadge =
            item.href === "/invitations" && pendingInvitationsCount > 0;

          return (
            <Link
              key={item.label}
              href={item.href}
              title={
                collapsed
                  ? showBadge
                    ? `${item.label} (${pendingInvitationsCount})`
                    : item.label
                  : undefined
              }
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                collapsed && "justify-center px-0",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg border border-primary/20 bg-primary/10"
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 size-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                  isActive && "text-primary"
                )}
                aria-hidden="true"
              />
              {!collapsed && (
                <span className="relative z-10 flex min-w-0 flex-1 items-center justify-between gap-2">
                  <span className="truncate">{item.label}</span>
                  {showBadge && (
                    <span
                      aria-label={`${pendingInvitationsCount} pending invitations`}
                      className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold text-primary-foreground"
                    >
                      {pendingInvitationsCount > 99
                        ? "99+"
                        : pendingInvitationsCount}
                    </span>
                  )}
                </span>
              )}
              {collapsed && showBadge && (
                <span
                  aria-label={`${pendingInvitationsCount} pending invitations`}
                  className="absolute top-1 right-2 z-20 flex size-2 rounded-full bg-primary ring-2 ring-card"
                />
              )}
            </Link>
          );
        })}

        {/* Projects Navigation Section */}
        <div className="pt-5">
          {!collapsed ? (
            <div className="space-y-2 border-t border-border/70 pt-4">
              <div className="flex items-center justify-between px-2">
                <span className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  Projects
                </span>
                {projects && projects.length > 0 && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {projects.length}
                  </span>
                )}
              </div>

              {isPending ? (
                <div className="space-y-1.5 px-1">
                  <div className="h-7 animate-pulse rounded-md bg-muted/70" />
                  <div className="h-7 animate-pulse rounded-md bg-muted/50" />
                </div>
              ) : isError ? (
                <div className="rounded-xl border border-border bg-background/50 p-3">
                  <p className="text-xs text-muted-foreground">
                    Unable to load projects right now.
                  </p>
                </div>
              ) : projects && projects.length > 0 ? (
                <ul className="space-y-1">
                  {projects.slice(0, 6).map((project) => (
                    <li key={project.id}>
                      <Link
                        href={`/projects/${project.id}`}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
                      >
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            project.status === "completed"
                              ? "bg-primary"
                              : "bg-muted-foreground/60"
                          )}
                        />
                        <span className="truncate">{project.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-background/50 p-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    No projects yet. Create a project to see it here.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div
              className="flex justify-center border-t border-border/70 pt-4"
              title="Projects"
            >
              <Link
                href="/dashboard#projects"
                aria-label="Projects"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
              >
                <RiFolder3Line className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </nav>
    </motion.aside>
  );
}

export { DashboardSidebar as Sidebar };
