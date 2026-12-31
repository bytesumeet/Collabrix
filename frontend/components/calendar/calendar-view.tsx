"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  RiAlertLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCalendarCheckLine,
  RiCalendarLine,
  RiFlagLine,
  RiRefreshLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import {
  CalendarProjectDeadlineCard,
  CalendarTaskCard,
} from "@/components/calendar/calendar-event-card";
import {
  WEEKDAY_LABELS,
  addDays,
  buildMonthGrid,
  buildWeekDays,
  formatFullDateLabel,
  formatMonthHeading,
  formatWeekHeading,
  toDateKey,
} from "@/components/calendar/calendar-utils";
import { Button } from "@/components/ui/button";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import {
  useCalendarEvents,
  type CalendarProjectDeadlineEvent,
  type CalendarTaskEvent,
} from "@/hooks/use-projects";
import type { TaskPriority, TaskStatus } from "@/types/dashboard";
import { cn } from "@/lib/utils";

type CalendarViewMode = "month" | "week" | "agenda";
type ScopeFilter = "all" | "mine";
type StatusFilter = "all" | TaskStatus;
type PriorityFilter = "all" | TaskPriority;

export function CalendarView() {
  const {
    projects,
    tasks,
    projectDeadlines,
    currentUserId,
    isPending,
    isError,
    refetchAll,
  } = useCalendarEvents();

  const today = React.useMemo(() => new Date(), []);
  const todayKey = React.useMemo(() => toDateKey(today), [today]);

  const [viewMode, setViewMode] = React.useState<CalendarViewMode>("month");
  const [anchorDate, setAnchorDate] = React.useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = React.useState<string>(() =>
    toDateKey(new Date())
  );

  const [projectFilter, setProjectFilter] = React.useState<string>("all");
  const [scopeFilter, setScopeFilter] = React.useState<ScopeFilter>("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] =
    React.useState<PriorityFilter>("all");

  const filteredTasks = React.useMemo(() => {
    return tasks.filter((task) => {
      if (projectFilter !== "all" && task.projectId !== projectFilter) {
        return false;
      }
      if (scopeFilter === "mine" && task.assignedTo !== currentUserId) {
        return false;
      }
      if (statusFilter !== "all" && task.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [
    tasks,
    projectFilter,
    scopeFilter,
    statusFilter,
    priorityFilter,
    currentUserId,
  ]);

  const filteredDeadlines = React.useMemo(() => {
    return projectDeadlines.filter((deadline) => {
      if (projectFilter !== "all" && deadline.projectId !== projectFilter) {
        return false;
      }
      return true;
    });
  }, [projectDeadlines, projectFilter]);

  const tasksByDate = React.useMemo(() => {
    const map = new Map<string, CalendarTaskEvent[]>();
    for (const task of filteredTasks) {
      const list = map.get(task.dateKey) ?? [];
      list.push(task);
      map.set(task.dateKey, list);
    }
    return map;
  }, [filteredTasks]);

  const deadlinesByDate = React.useMemo(() => {
    const map = new Map<string, CalendarProjectDeadlineEvent[]>();
    for (const deadline of filteredDeadlines) {
      const list = map.get(deadline.dateKey) ?? [];
      list.push(deadline);
      map.set(deadline.dateKey, list);
    }
    return map;
  }, [filteredDeadlines]);

  const monthCells = React.useMemo(
    () => buildMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth()),
    [anchorDate]
  );

  const weekDays = React.useMemo(
    () => buildWeekDays(anchorDate),
    [anchorDate]
  );

  const { overdueTasks, upcomingByDate } = React.useMemo(() => {
    const overdue: CalendarTaskEvent[] = [];
    const upcomingMap = new Map<
      string,
      {
        tasks: CalendarTaskEvent[];
        deadlines: CalendarProjectDeadlineEvent[];
      }
    >();

    for (const task of filteredTasks) {
      if (task.status !== "completed" && task.dateKey < todayKey) {
        overdue.push(task);
      } else if (task.dateKey >= todayKey) {
        const entry = upcomingMap.get(task.dateKey) ?? {
          tasks: [],
          deadlines: [],
        };
        entry.tasks.push(task);
        upcomingMap.set(task.dateKey, entry);
      }
    }

    for (const deadline of filteredDeadlines) {
      if (deadline.dateKey >= todayKey) {
        const entry = upcomingMap.get(deadline.dateKey) ?? {
          tasks: [],
          deadlines: [],
        };
        entry.deadlines.push(deadline);
        upcomingMap.set(deadline.dateKey, entry);
      }
    }

    overdue.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    const grouped = Array.from(upcomingMap.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    );

    return { overdueTasks: overdue, upcomingByDate: grouped };
  }, [filteredTasks, filteredDeadlines, todayKey]);

  const selectedDayTasks = tasksByDate.get(selectedDateKey) ?? [];
  const selectedDayDeadlines = deadlinesByDate.get(selectedDateKey) ?? [];

  const handleNavigate = (direction: -1 | 1) => {
    if (viewMode === "week") {
      setAnchorDate((prev) => addDays(prev, direction * 7));
      return;
    }
    setAnchorDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + direction, 1)
    );
  };

  const handleToday = () => {
    const now = new Date();
    setAnchorDate(now);
    setSelectedDateKey(toDateKey(now));
  };

  const headingLabel =
    viewMode === "week"
      ? formatWeekHeading(anchorDate)
      : formatMonthHeading(anchorDate);

  const hasAnyDatedEvents = tasks.length > 0 || projectDeadlines.length > 0;
  const hasFilteredEvents =
    filteredTasks.length > 0 || filteredDeadlines.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track task due dates and project deadlines across your accessible
            projects.
          </p>
        </div>

        {/* View Switcher */}
        <div
          role="tablist"
          aria-label="Calendar view mode"
          className="inline-flex self-start rounded-xl border border-border bg-card p-1"
        >
          {(["month", "week", "agenda"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={viewMode === mode}
              onClick={() => setViewMode(mode)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                viewMode === mode
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Filters & Date Navigation */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {viewMode !== "agenda" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => handleNavigate(-1)}
                  aria-label={
                    viewMode === "week" ? "Previous week" : "Previous month"
                  }
                >
                  <RiArrowLeftSLine className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleToday}
                >
                  Today
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => handleNavigate(1)}
                  aria-label={viewMode === "week" ? "Next week" : "Next month"}
                >
                  <RiArrowRightSLine className="size-4" aria-hidden="true" />
                </Button>
                <h2 className="ml-1 font-heading text-base font-semibold text-foreground sm:text-lg">
                  {headingLabel}
                </h2>
              </>
            )}
            {viewMode === "agenda" && (
              <div className="flex items-center gap-2">
                <RiCalendarCheckLine
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Upcoming & Overdue Schedule
                </h2>
              </div>
            )}
          </div>

          {/* Scope Toggle */}
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setScopeFilter("all")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                scopeFilter === "all"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All Tasks
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter("mine")}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                scopeFilter === "mine"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Assigned to Me
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-border/70 pt-3 sm:grid-cols-3">
          <SelectDropdown
            ariaLabel="Filter by project"
            value={projectFilter}
            onChange={setProjectFilter}
            className="h-9 rounded-lg px-3 text-xs"
            options={[
              { value: "all", label: "All Projects" },
              ...projects.map((project) => ({
                value: project.id,
                label: project.title,
              })),
            ]}
          />

          <SelectDropdown
            ariaLabel="Filter by task status"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as StatusFilter)}
            className="h-9 rounded-lg px-3 text-xs"
            options={[
              { value: "all", label: "All Statuses" },
              { value: "todo", label: "To Do" },
              { value: "in_progress", label: "In Progress" },
              { value: "completed", label: "Completed" },
            ]}
          />

          <SelectDropdown
            ariaLabel="Filter by task priority"
            value={priorityFilter}
            onChange={(val) => setPriorityFilter(val as PriorityFilter)}
            className="h-9 rounded-lg px-3 text-xs"
            options={[
              { value: "all", label: "All Priorities" },
              { value: "high", label: "High Priority" },
              { value: "medium", label: "Medium Priority" },
              { value: "low", label: "Low Priority" },
            ]}
          />
        </div>
      </div>

      {/* Loading / Error / Empty / Views */}
      {isPending ? (
        <div
          aria-label="Loading calendar"
          className="h-96 animate-pulse rounded-2xl border border-border bg-card/60"
        />
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <RiAlertLine className="size-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
            Unable to load calendar events
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            We couldn&apos;t fetch your project tasks right now.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-5 gap-2"
            onClick={() => void refetchAll()}
          >
            <RiRefreshLine className="size-4" aria-hidden="true" />
            <span>Try Again</span>
          </Button>
        </div>
      ) : !hasAnyDatedEvents ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <RiCalendarLine className="size-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">
            No scheduled due dates yet
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Add a due date to a task or project to see upcoming deadlines and
            milestones on your calendar.
          </p>
          <Link
            href="/projects"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Browse Projects
          </Link>
        </div>
      ) : !hasFilteredEvents ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <p className="text-sm font-medium text-foreground">
            No dated tasks match your current filters.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              setProjectFilter("all");
              setScopeFilter("all");
              setStatusFilter("all");
              setPriorityFilter("all");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : viewMode === "month" ? (
        <div className="space-y-6">
          {/* Month Grid */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
            <div className="grid grid-cols-7 border-b border-border bg-muted/40">
              {WEEKDAY_LABELS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2.5 text-center font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {monthCells.map((cell) => {
                const dayTasks = tasksByDate.get(cell.dateKey) ?? [];
                const dayDeadlines = deadlinesByDate.get(cell.dateKey) ?? [];
                const totalCount = dayTasks.length + dayDeadlines.length;
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === selectedDateKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDateKey(cell.dateKey)}
                    className={cn(
                      "flex min-h-[92px] flex-col items-stretch border-r border-b border-border/70 p-1.5 text-left transition-colors last:border-r-0 hover:bg-muted/40 sm:min-h-[110px] sm:p-2",
                      !cell.inCurrentMonth && "bg-muted/20 text-muted-foreground/60",
                      isSelected && "bg-primary/8 ring-1 ring-inset ring-primary/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-md font-mono text-xs font-medium",
                          isToday
                            ? "bg-primary font-semibold text-primary-foreground"
                            : cell.inCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground/60"
                        )}
                      >
                        {cell.date.getDate()}
                      </span>
                      {totalCount > 1 && (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                          {totalCount}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {dayDeadlines.slice(0, 1).map((dl) => (
                        <div
                          key={dl.id}
                          className="flex items-center gap-1 truncate rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                        >
                          <RiFlagLine
                            className="size-2.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{dl.title}</span>
                        </div>
                      ))}

                      {dayTasks.slice(0, 2).map((task) => {
                        const overdue =
                          task.status !== "completed" &&
                          task.dateKey < todayKey;
                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "truncate rounded px-1.5 py-0.5 text-[10px] font-medium",
                              task.status === "completed"
                                ? "bg-muted text-muted-foreground line-through"
                                : overdue
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-secondary text-secondary-foreground"
                            )}
                          >
                            {task.title}
                          </div>
                        );
                      })}

                      {totalCount > 3 && (
                        <p className="px-1 font-mono text-[10px] text-muted-foreground">
                          +{totalCount - 3} more
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Details */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
              <div>
                <h3 className="font-heading text-base font-semibold text-card-foreground">
                  {formatFullDateLabel(selectedDateKey)}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {selectedDayTasks.length + selectedDayDeadlines.length}{" "}
                  scheduled item
                  {selectedDayTasks.length + selectedDayDeadlines.length === 1
                    ? ""
                    : "s"}
                </p>
              </div>
              {selectedDateKey !== todayKey && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleToday}
                >
                  Jump to Today
                </Button>
              )}
            </div>

            {selectedDayTasks.length === 0 &&
            selectedDayDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No tasks or project deadlines due on this date.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {selectedDayDeadlines.map((dl) => (
                  <CalendarProjectDeadlineCard
                    key={dl.id}
                    event={dl}
                    todayKey={todayKey}
                  />
                ))}
                {selectedDayTasks.map((task) => (
                  <CalendarTaskCard
                    key={task.id}
                    event={task}
                    todayKey={todayKey}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : viewMode === "week" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-7">
          {weekDays.map((day) => {
            const dayTasks = tasksByDate.get(day.dateKey) ?? [];
            const dayDeadlines = deadlinesByDate.get(day.dateKey) ?? [];
            const isToday = day.dateKey === todayKey;

            return (
              <div
                key={day.dateKey}
                className={cn(
                  "flex min-h-[220px] flex-col rounded-2xl border bg-card p-3 shadow-2xs",
                  isToday ? "border-primary/50 bg-primary/5" : "border-border"
                )}
              >
                <div className="mb-3 flex items-center justify-between border-b border-border/70 pb-2">
                  <div>
                    <p className="font-mono text-[11px] font-medium text-muted-foreground uppercase">
                      {WEEKDAY_LABELS[day.date.getDay()]}
                    </p>
                    <p
                      className={cn(
                        "font-heading text-sm font-semibold",
                        isToday ? "text-primary" : "text-foreground"
                      )}
                    >
                      {new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                      }).format(day.date)}
                    </p>
                  </div>
                  {isToday && (
                    <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                      Today
                    </span>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  {dayDeadlines.map((dl) => (
                    <Link
                      key={dl.id}
                      href={`/projects/${dl.projectId}`}
                      className="block rounded-lg border border-primary/25 bg-primary/10 p-2 text-xs font-medium text-primary hover:bg-primary/15"
                    >
                      <span className="inline-flex items-center gap-1">
                        <RiFlagLine className="size-3 shrink-0" />
                        <span className="truncate">{dl.title}</span>
                      </span>
                    </Link>
                  ))}

                  {dayTasks.length === 0 && dayDeadlines.length === 0 ? (
                    <p className="py-8 text-center text-[11px] text-muted-foreground">
                      No deadlines
                    </p>
                  ) : (
                    dayTasks.map((task) => {
                      const overdue =
                        task.status !== "completed" &&
                        task.dateKey < todayKey;
                      return (
                        <Link
                          key={task.id}
                          href={`/projects/${task.projectId}/tasks/${task.id}`}
                          className={cn(
                            "block rounded-xl border p-2.5 transition-colors hover:border-primary/40",
                            overdue
                              ? "border-destructive/35 bg-destructive/5"
                              : "border-border bg-background/60"
                          )}
                        >
                          <p
                            className={cn(
                              "truncate text-xs font-medium text-foreground",
                              task.status === "completed" &&
                                "line-through opacity-75"
                            )}
                          >
                            {task.title}
                          </p>
                          <p className="mt-1 truncate text-[10px] text-muted-foreground">
                            {task.projectTitle}
                            {task.assigneeUsername
                              ? ` · @${task.assigneeUsername}`
                              : ""}
                          </p>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Agenda View */
        <div className="space-y-6">
          {overdueTasks.length > 0 && (
            <section
              aria-label="Overdue tasks"
              className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-heading text-sm font-semibold text-destructive">
                  Overdue ({overdueTasks.length})
                </h3>
              </div>
              <div className="space-y-2.5">
                {overdueTasks.map((task) => (
                  <CalendarTaskCard
                    key={task.id}
                    event={task}
                    todayKey={todayKey}
                  />
                ))}
              </div>
            </section>
          )}

          {upcomingByDate.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center text-sm text-muted-foreground">
              No upcoming deadlines from today onward.
            </div>
          ) : (
            <div className="space-y-5">
              {upcomingByDate.map(([dateKey, group]) => (
                <section key={dateKey} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-sm font-semibold text-foreground">
                      {formatFullDateLabel(dateKey)}
                    </h3>
                    {dateKey === todayKey && (
                      <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                        Today
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {group.deadlines.map((dl) => (
                      <CalendarProjectDeadlineCard
                        key={dl.id}
                        event={dl}
                        todayKey={todayKey}
                      />
                    ))}
                    {group.tasks.map((task) => (
                      <CalendarTaskCard
                        key={task.id}
                        event={task}
                        todayKey={todayKey}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
