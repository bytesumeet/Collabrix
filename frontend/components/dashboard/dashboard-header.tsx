"use client";

import {
  RiMenuLine,
  RiNotification3Line,
  RiSearchLine,
  RiSideBarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/landing/theme-toggle";
import { DashboardBreadcrumbs } from "@/components/dashboard/dashboard-breadcrumbs";
import { UserProfileMenu } from "@/components/dashboard/user-menu";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/types/auth";

interface DashboardHeaderProps {
  user: AuthUser;
  collapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

export function DashboardHeader({
  user,
  collapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile sidebar trigger */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <RiMenuLine className="size-5" aria-hidden="true" />
        </Button>

        {/* Desktop sidebar collapse toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden text-muted-foreground hover:text-foreground lg:inline-flex"
        >
          <RiSideBarLine className="size-4.5" aria-hidden="true" />
        </Button>

        <DashboardBreadcrumbs />
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Search UI (visual only) */}
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-card/80 px-2.5 py-1.5 text-xs text-muted-foreground md:flex md:w-56 lg:w-64">
          <RiSearchLine className="size-3.5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search workspace"
            placeholder="Search workspace..."
            className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </div>

        {/* Notification icon (visual only) */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          title="Notifications"
          className="text-muted-foreground hover:text-foreground"
        >
          <RiNotification3Line className="size-4" aria-hidden="true" />
        </Button>

        <ThemeToggle />

        <UserProfileMenu user={user} />
      </div>
    </header>
  );
}
