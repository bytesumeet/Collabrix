"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import {
  RiCloseLine,
  RiDashboardLine,
  RiLogoutBoxRLine,
  RiMenuLine,
} from "@remixicon/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from "@/components/landing/motion-primitives";
import { ThemeToggle } from "@/components/landing/theme-toggle";
import { useCurrentUser, useSignOut } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { scrollY } = useScroll();
  const { data: currentUser } = useCurrentUser();
  const signOutMutation = useSignOut();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const isScrolled = latest > 16;
    if (isScrolled !== scrolled) {
      setScrolled(isScrolled);
    }
  });

  return (
    <motion.header
      initial={false}
      animate={{
        borderBottomColor: scrolled
          ? "var(--border)"
          : "color-mix(in oklch, var(--border) 50%, transparent)",
      }}
      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
      className={cn(
        "sticky top-0 z-50 w-full border-b backdrop-blur-md transition-[background-color,box-shadow] duration-200",
        scrolled
          ? "bg-background/90 shadow-xs supports-[backdrop-filter]:bg-background/80"
          : "bg-background/70 supports-[backdrop-filter]:bg-background/60"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <motion.a
          href="#"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={SPRING_SNAPPY}
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Collabrix home"
        >
          <CollabrixLogo />
        </motion.a>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <motion.a
              key={item.href}
              href={item.href}
              whileHover={{ y: -1 }}
              transition={SPRING_SNAPPY}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
            </motion.a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {currentUser ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                @{currentUser.username}
              </Link>
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "gap-1.5"
                )}
              >
                <RiDashboardLine className="size-4" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="default"
                disabled={signOutMutation.isPending}
                onClick={() => signOutMutation.mutate()}
                className="gap-1.5"
              >
                <RiLogoutBoxRLine className="size-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "default" })
                )}
              >
                Login
              </Link>
              <Link
                href="/sign-up"
                className={cn(
                  buttonVariants({ variant: "default", size: "default" })
                )}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <ThemeToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mobileOpen ? "close" : "menu"}
                initial={{ opacity: 0, rotate: -20, scale: 0.85 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 20, scale: 0.85 }}
                transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                className="inline-flex items-center justify-center"
              >
                {mobileOpen ? (
                  <RiCloseLine className="size-5" aria-hidden="true" />
                ) : (
                  <RiMenuLine className="size-5" aria-hidden="true" />
                )}
              </motion.span>
            </AnimatePresence>
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            className="overflow-hidden border-t border-border/60 bg-background/95 backdrop-blur-md md:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6"
            >
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-border/60 pt-3">
                {currentUser ? (
                  <>
                    <div className="px-3 py-1.5 font-mono text-xs font-medium text-muted-foreground">
                      Signed in as @{currentUser.username}
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "default", size: "lg" }),
                        "w-full justify-center gap-1.5"
                      )}
                    >
                      <RiDashboardLine className="size-4" aria-hidden="true" />
                      <span>Go to Dashboard</span>
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      disabled={signOutMutation.isPending}
                      onClick={() => {
                        signOutMutation.mutate();
                        setMobileOpen(false);
                      }}
                      className="w-full justify-center gap-1.5"
                    >
                      <RiLogoutBoxRLine className="size-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </Button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/sign-in"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "w-full justify-center"
                      )}
                    >
                      Login
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "default", size: "lg" }),
                        "w-full justify-center"
                      )}
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
