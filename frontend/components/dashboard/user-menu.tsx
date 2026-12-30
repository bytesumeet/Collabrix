"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiArrowDownSLine,
  RiLoader4Line,
  RiLogoutBoxRLine,
  RiSettings3Line,
  RiUserLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { useSignOut } from "@/hooks/use-auth";
import type { AuthUser } from "@/types/auth";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  user: AuthUser;
}

function getInitials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "CL").toUpperCase();
}

export function UserProfileMenu({ user }: UserMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();
  const signOutMutation = useSignOut();

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    try {
      await signOutMutation.mutateAsync();
    } finally {
      setOpen(false);
      router.replace("/sign-in");
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1.5 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-6 items-center justify-center rounded-md bg-primary/15 font-mono text-[11px] font-semibold text-primary">
          {getInitials(user.username)}
        </span>
        <span className="hidden max-w-28 truncate text-xs font-medium text-foreground sm:inline">
          {user.username}
        </span>
        <RiArrowDownSLine
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="User menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute right-0 z-40 mt-2 w-56 origin-top-right rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            <div className="border-b border-border/70 px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-foreground">
                @{user.username}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>

            <div className="py-1">
              <Link
                href="/dashboard#profile"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RiUserLine
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Profile</span>
              </Link>

              <Link
                href="/dashboard#settings"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RiSettings3Line
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Settings</span>
              </Link>
            </div>

            <div className="border-t border-border/70 pt-1">
              <button
                type="button"
                role="menuitem"
                disabled={signOutMutation.isPending}
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                {signOutMutation.isPending ? (
                  <RiLoader4Line
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <RiLogoutBoxRLine className="size-4" aria-hidden="true" />
                )}
                <span>
                  {signOutMutation.isPending ? "Signing out..." : "Logout"}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { UserProfileMenu as UserMenu };
