"use client";

import { motion } from "motion/react";
import { RiArrowRightLine } from "@remixicon/react";
import { buttonVariants } from "@/components/ui/button";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
} from "@/components/landing/motion-primitives";
import { useCurrentUser } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function CtaSection() {
  const { data: currentUser, isPending: isAuthLoading } = useCurrentUser();
  return (
    <section
      id="cta"
      className="scroll-mt-16 border-b border-border/60 bg-muted/30 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
          className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-sm sm:px-12 sm:py-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
          />

          <div className="mx-auto max-w-2xl">
            <h2 className="font-heading text-3xl font-semibold tracking-tight text-card-foreground sm:text-4xl">
              Your next great project starts here.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Bring your team together and turn ideas into meaningful progress
              with Collabrix.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {isAuthLoading ? (
                <span
                  role="status"
                  aria-label="Checking session"
                  className="h-10 w-44 animate-pulse rounded-lg bg-muted/70"
                />
              ) : (
                <motion.a
                  href={currentUser ? "/dashboard" : "/sign-up"}
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "group h-10 gap-2 px-6 text-sm font-medium shadow-xs"
                  )}
                >
                  <span>
                    {currentUser ? "Go to Dashboard" : "Get Started Free"}
                  </span>
                  <RiArrowRightLine
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </motion.a>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
