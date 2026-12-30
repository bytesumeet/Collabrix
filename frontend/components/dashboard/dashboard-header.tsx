"use client";

import {
  RiMenuLine,
  RiSideBarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/landing/theme-toggle";
import { DashboardBreadcrumbs } from "@/components/dashboard/dashboard-breadcrumbs";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { UserProfileMenu } from "@/components/dashboard/user-menu";
import { WorkspaceCommandPalette } from "@/components/dashboard/workspace-command-palette";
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
        <WorkspaceCommandPalette />

        <NotificationBell />

        <ThemeToggle />

        <UserProfileMenu user={user} />
      </div>
    </header>
  );
}
