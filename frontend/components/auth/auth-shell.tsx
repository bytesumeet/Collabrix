"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { RiArrowLeftLine } from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import {
  EASE_OUT_EXPO,
  MotionProvider,
} from "@/components/landing/motion-primitives";
import { ThemeToggle } from "@/components/landing/theme-toggle";

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <MotionProvider>
      <div className="marketing-theme relative flex min-h-screen flex-col bg-background text-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.22] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_55%,transparent_100%)]"
        />

        <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CollabrixLogo />
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RiArrowLeftLine className="size-3.5" aria-hidden="true" />
              <span>Back to home</span>
            </Link>
          </div>
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="w-full max-w-md"
          >
            <div className="rounded-2xl border border-border bg-card p-6 shadow-lg sm:p-8">
              <div className="mb-6">
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-card-foreground">
                  {title}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>

              {children}

              {footer && (
                <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
                  {footer}
                </div>
              )}
            </div>
          </motion.div>
        </main>
      </div>
    </MotionProvider>
  );
}
