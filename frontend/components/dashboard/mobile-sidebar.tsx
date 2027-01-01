"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { RiCloseLine, RiFolder3Line } from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { DASHBOARD_NAV_ITEMS } from "@/components/dashboard/sidebar";
import { Button } from "@/components/ui/button";
import { useUserProjects } from "@/hooks/use-dashboard";
import { useMyPendingInvitations } from "@/hooks/use-invitations";
import { cn } from "@/lib/utils";

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function MobileSidebar({ open, onClose }: MobileSidebarProps) {
  const pathname = usePathname();
  const { data: projects, isPending, isError } = useUserProjects(open);
  const { data: pendingInvitations } = useMyPendingInvitations();
  const pendingInvitationsCount = pendingInvitations?.length ?? 0;

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-background/70 backdrop-blur-xs"
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            aria-label="Mobile dashboard navigation"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-border/70 px-4">
              <Link
                href="/dashboard"
                onClick={onClose}
                className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CollabrixLogo />
              </Link>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onClose}
                aria-label="Close navigation sidebar"
              >
                <RiCloseLine className="size-5" aria-hidden="true" />
              </Button>
            </div>

            <nav
              aria-label="Mobile navigation"
              className="flex-1 space-y-1 overflow-y-auto overscroll-none p-3"
            >
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  (item.href === "/dashboard" && pathname === "/dashboard") ||
                  (item.href === "/projects" &&
                    pathname.startsWith("/projects")) ||
                  (item.href === "/my-tasks" &&
                    pathname.startsWith("/my-tasks")) ||
                  (item.href === "/invitations" &&
                    pathname === "/invitations") ||
                  (item.href === "/calendar" &&
                    pathname.startsWith("/calendar")) ||
                  (item.href === "/settings" &&
                    pathname.startsWith("/settings"));
                const showBadge =
                  item.href === "/invitations" && pendingInvitationsCount > 0;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "border border-primary/20 bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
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
                  </Link>
                );
              })}

              <div className="pt-5">
                <div className="space-y-2 border-t border-border/70 pt-4">
                  <div className="flex items-center justify-between px-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      <RiFolder3Line className="size-3.5" aria-hidden="true" />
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
                            onClick={onClose}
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
              </div>
            </nav>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
