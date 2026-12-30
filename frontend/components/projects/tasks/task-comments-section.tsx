"use client";

import { motion } from "motion/react";
import { RiChat3Line } from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";

export function TaskCommentsSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.05, ease: EASE_OUT_EXPO }}
      aria-label="Task discussion"
      className="rounded-2xl border border-border bg-card p-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiChat3Line className="size-4" aria-hidden="true" />
          </div>
          <h3 className="font-heading text-base font-semibold text-card-foreground">
            Comments
          </h3>
        </div>
        <span className="rounded-md border border-border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          Unavailable
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <RiChat3Line className="size-5" aria-hidden="true" />
        </div>
        <h4 className="mt-3 font-heading text-sm font-semibold text-foreground">
          Task comments not available yet
        </h4>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          The backend does not yet expose task comment endpoints. Team
          discussions will appear here once comment APIs are added.
        </p>
      </div>
    </motion.section>
  );
}
