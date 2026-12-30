"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  RiCheckDoubleLine,
  RiCheckboxCircleFill,
  RiErrorWarningLine,
  RiFileTextLine,
  RiLockLine,
  RiSendPlane2Line,
  RiShieldCheckLine,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import {
  FadeUp,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

const SUBMISSION_STEPS = [
  {
    step: "01",
    title: "Member receives an assigned task",
    description:
      "Clear ownership ensures only the assigned member (or owner/admin for unassigned tasks) submits work.",
    icon: RiUserLine,
  },
  {
    step: "02",
    title: "Complete work & submit a written summary",
    description:
      "The assignee documents what was completed and submits it for review right on the task page.",
    icon: RiSendPlane2Line,
  },
  {
    step: "03",
    title: "Owner or Admin reviews the submission",
    description:
      "Reviewers receive an immediate notification naming the task—and admin-assigned tasks are reviewed by the Owner.",
    icon: RiShieldCheckLine,
  },
  {
    step: "04",
    title: "Approve or request changes with feedback",
    description:
      "If changes are requested, the member updates their summary and resubmits. Invalid transitions are blocked.",
    icon: RiErrorWarningLine,
  },
  {
    step: "05",
    title: "Approved work unlocks task completion",
    description:
      "A task cannot be marked Completed until its latest work submission has been explicitly approved.",
    icon: RiCheckDoubleLine,
  },
];

type PreviewState = "pending_review" | "changes_requested" | "approved";

export function SubmissionWorkflowSection() {
  const [previewState, setPreviewState] =
    React.useState<PreviewState>("approved");

  return (
    <section
      id="submissions"
      className="scroll-mt-16 border-b border-border/60 bg-muted/25 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Workflow explanation */}
          <div className="lg:col-span-6">
            <FadeUp>
              <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
                Accountable Delivery
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Built-in work submission &amp; approval gating.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                In Collabrix, marking a task complete isn&apos;t just a checkbox.
                Every deliverable goes through a structured, text-based
                submission and review cycle before completion is unlocked.
              </p>
            </FadeUp>

            <motion.ol
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="mt-8 space-y-4"
            >
              {SUBMISSION_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.li
                    key={item.step}
                    variants={fadeUpVariants}
                    className="flex items-start gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-2xs"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {item.step}
                        </span>
                        <h3 className="font-heading text-sm font-semibold text-card-foreground">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </motion.li>
                );
              })}
            </motion.ol>
          </div>

          {/* Right: Interactive static preview of Submission Gate */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <RiFileTextLine className="size-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-semibold text-card-foreground">
                      Work Submission Preview
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Interactive state walkthrough
                    </p>
                  </div>
                </div>

                {/* State selector */}
                <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[11px]">
                  {(
                    [
                      { id: "pending_review", label: "Pending" },
                      { id: "changes_requested", label: "Changes" },
                      { id: "approved", label: "Approved" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewState(tab.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition-colors",
                        previewState === tab.id
                          ? "bg-background text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Task Status Gate Banner */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/70 p-4">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Implement dashboard overview API
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    Assignee: @maya · Reviewer: @aarav (Owner)
                  </p>
                </div>

                <motion.span
                  whileHover={{ scale: 1.02 }}
                  transition={SPRING_SNAPPY}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium",
                    previewState === "approved"
                      ? "border-primary/30 bg-primary/12 text-primary"
                      : "border-border bg-muted text-muted-foreground"
                  )}
                >
                  {previewState === "approved" ? (
                    <RiCheckboxCircleFill
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <RiLockLine className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {previewState === "approved"
                      ? "Completed Unlocked"
                      : "Completed Locked"}
                  </span>
                </motion.span>
              </div>

              {/* Submission Card */}
              <div className="mt-4 rounded-xl border border-border/80 bg-background/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    @maya · Written Submission
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                      previewState === "pending_review" &&
                        "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
                      previewState === "changes_requested" &&
                        "border-destructive/30 bg-destructive/10 text-destructive",
                      previewState === "approved" &&
                        "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    )}
                  >
                    {previewState === "pending_review" && (
                      <>
                        <RiTimeLine className="size-3" aria-hidden="true" />
                        <span>Pending Review</span>
                      </>
                    )}
                    {previewState === "changes_requested" && (
                      <>
                        <RiErrorWarningLine
                          className="size-3"
                          aria-hidden="true"
                        />
                        <span>Changes Requested</span>
                      </>
                    )}
                    {previewState === "approved" && (
                      <>
                        <RiCheckDoubleLine
                          className="size-3"
                          aria-hidden="true"
                        />
                        <span>Approved</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  &ldquo;Added overview stats, recent projects, assigned tasks,
                  and scoped activity aggregation with parameterized Drizzle
                  queries and integration tests.&rdquo;
                </p>

                {previewState !== "pending_review" && (
                  <div className="mt-3 rounded-lg border border-border/70 bg-muted/40 p-3 text-xs">
                    <p className="font-medium text-foreground">
                      Review Feedback from @aarav
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {previewState === "changes_requested"
                        ? "Please ensure overdue task counts exclude completed tasks before resubmitting."
                        : "Verified edge cases and tests. Approved — ready to mark Completed."}
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-4 text-center font-mono text-[11px] text-muted-foreground">
                {previewState === "approved"
                  ? "Submission approved — authorized users can now mark the task Completed."
                  : "Task cannot transition to Completed until the latest submission is approved."}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
