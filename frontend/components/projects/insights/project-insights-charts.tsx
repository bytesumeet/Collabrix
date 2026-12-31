"use client";

import * as React from "react";
import { motion } from "motion/react";
import type { ProjectInsightsData } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface StatusDonutChartProps {
  byStatus: ProjectInsightsData["taskDistribution"]["byStatus"];
  totalInRange: number;
}

export function StatusDonutChart({
  byStatus,
  totalInRange,
}: StatusDonutChartProps) {
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);

  if (totalInRange === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
        No tasks created in this date range to chart.
      </div>
    );
  }

  const segments = [
    {
      key: "completed",
      label: "Completed",
      value: byStatus.completed,
      strokeClass: "stroke-primary",
      dotClass: "bg-primary",
    },
    {
      key: "in_progress",
      label: "In Progress",
      value: byStatus.in_progress,
      strokeClass: "stroke-zinc-500 dark:stroke-zinc-400",
      dotClass: "bg-zinc-500 dark:bg-zinc-400",
    },
    {
      key: "todo",
      label: "To Do",
      value: byStatus.todo,
      strokeClass: "stroke-zinc-300 dark:stroke-zinc-700",
      dotClass: "bg-zinc-300 dark:bg-zinc-700",
    },
  ];

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offsets = segments.reduce<number[]>((acc, _seg, index) => {
    if (index === 0) return [0];
    const prevLength = (segments[index - 1].value / totalInRange) * circumference;
    return [...acc, acc[index - 1] + prevLength];
  }, []);

  const hovered = segments.find((s) => s.key === hoveredKey) ?? null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative flex size-36 shrink-0 items-center justify-center">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90">
          {segments.map((seg, index) => {
            if (seg.value === 0) return null;
            const segLength = (seg.value / totalInRange) * circumference;
            const dashOffset = -offsets[index];
            return (
              <circle
                key={seg.key}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                strokeWidth="16"
                strokeDasharray={`${segLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={cn(
                  "cursor-pointer transition-opacity duration-150",
                  seg.strokeClass,
                  hoveredKey && hoveredKey !== seg.key && "opacity-45"
                )}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-heading text-xl font-bold text-foreground">
            {hovered ? hovered.value : totalInRange}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {hovered ? hovered.label : "Tasks"}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / totalInRange) * 100);
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredKey(seg.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", seg.dotClass)} />
                <span className="font-medium text-foreground">{seg.label}</span>
              </div>
              <span className="font-mono text-muted-foreground">
                {seg.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface PriorityBarChartProps {
  byPriority: ProjectInsightsData["taskDistribution"]["byPriority"];
  totalInRange: number;
}

export function PriorityBarChart({
  byPriority,
  totalInRange,
}: PriorityBarChartProps) {
  if (totalInRange === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
        No priority data in this date range.
      </div>
    );
  }

  const bars = [
    {
      key: "high",
      label: "High",
      value: byPriority.high,
      barClass: "bg-destructive/80",
    },
    {
      key: "medium",
      label: "Medium",
      value: byPriority.medium,
      barClass: "bg-primary",
    },
    {
      key: "low",
      label: "Low",
      value: byPriority.low,
      barClass: "bg-zinc-400 dark:bg-zinc-500",
    },
  ];

  const maxVal = Math.max(...bars.map((b) => b.value), 1);

  return (
    <div className="space-y-3.5">
      {bars.map((bar) => {
        const widthPct = (bar.value / maxVal) * 100;
        const sharePct = Math.round((bar.value / totalInRange) * 100);
        return (
          <div key={bar.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{bar.label}</span>
              <span className="font-mono text-muted-foreground">
                {bar.value} ({sharePct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${widthPct}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className={cn("h-full rounded-full", bar.barClass)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface TeamWorkloadChartProps {
  workload: ProjectInsightsData["teamWorkload"];
}

export function TeamWorkloadChart({ workload }: TeamWorkloadChartProps) {
  const hasAnyAssigned = workload.some((m) => m.totalAssigned > 0);

  if (workload.length === 0 || !hasAnyAssigned) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-4 text-center text-xs text-muted-foreground">
        No assigned tasks across team members yet.
      </div>
    );
  }

  const maxAssigned = Math.max(...workload.map((m) => m.totalAssigned), 1);

  return (
    <div className="space-y-4">
      {workload.map((member) => {
        const completedPct = (member.completed / maxAssigned) * 100;
        const inProgressPct = (member.inProgress / maxAssigned) * 100;
        const todoPct = (member.todo / maxAssigned) * 100;

        return (
          <div key={member.userId} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-medium text-foreground">
                @{member.username}
              </span>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                <span>{member.totalAssigned} assigned</span>
                <span>·</span>
                <span className="text-primary">{member.completed} done</span>
                <span>·</span>
                <span>{member.inProgress} active</span>
                {member.overdue > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-destructive">
                      {member.overdue} overdue
                    </span>
                  </>
                )}
              </div>
            </div>

            <div
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
              title={`@${member.username}: ${member.completed} completed, ${member.inProgress} in progress, ${member.todo} to do`}
            >
              {member.completed > 0 && (
                <div
                  style={{ width: `${completedPct}%` }}
                  className="h-full bg-primary transition-all duration-300"
                />
              )}
              {member.inProgress > 0 && (
                <div
                  style={{ width: `${inProgressPct}%` }}
                  className="h-full bg-zinc-500 transition-all duration-300 dark:bg-zinc-400"
                />
              )}
              {member.todo > 0 && (
                <div
                  style={{ width: `${todoPct}%` }}
                  className="h-full bg-zinc-300 transition-all duration-300 dark:bg-zinc-600"
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
