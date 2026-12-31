"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCalendarLine,
  RiCloseLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function parseYmd(value?: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

interface CalendarCell {
  date: Date;
  inCurrentMonth: boolean;
}

function buildCalendarGrid(viewYear: number, viewMonth: number): CalendarCell[] {
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const gridStart = new Date(viewYear, viewMonth, 1 - startWeekday);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      date: cellDate,
      inCurrentMonth: cellDate.getMonth() === viewMonth,
    });
  }
  return cells;
}

interface DatePickerProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  minDate?: string;
  placeholder?: string;
  className?: string;
}

export function DatePicker({
  id,
  value,
  onChange,
  disabled = false,
  invalid = false,
  minDate,
  placeholder = "Select due date",
  className,
}: DatePickerProps) {
  const parsedValue = React.useMemo(() => parseYmd(value), [value]);
  const today = React.useMemo(() => new Date(), []);

  const [open, setOpen] = React.useState(false);
  const [viewMonth, setViewMonth] = React.useState(() => {
    const base = parsedValue ?? new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = 288;
    const estimatedHeight = 324;
    const openUpward =
      window.innerHeight - rect.bottom < estimatedHeight + 12 &&
      rect.top > estimatedHeight + 12;

    const clampedLeft = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popoverWidth - 8)
    );

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      openUpward,
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;

    updatePosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const handleViewportChange = () => {
      updatePosition();
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      const base = parsedValue ?? new Date();
      setViewMonth({ year: base.getFullYear(), month: base.getMonth() });
      updatePosition();
    }
    setOpen((prev) => !prev);
  };

  const handleSelectDate = (date: Date) => {
    onChange(formatYmd(date));
    setOpen(false);
  };

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled) return;
    onChange("");
  };

  const cells = React.useMemo(
    () => buildCalendarGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  );

  const monthLabel = React.useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(new Date(viewMonth.year, viewMonth.month, 1)),
    [viewMonth.year, viewMonth.month]
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-invalid={invalid || undefined}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-input bg-background px-3.5 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
          invalid &&
            "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25",
          className
        )}
      >
        <span
          className={cn(
            "truncate",
            parsedValue ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {parsedValue ? formatDisplayDate(parsedValue) : placeholder}
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {parsedValue && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear due date"
              onClick={handleClear}
              className="rounded-md p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RiCloseLine className="size-3.5" aria-hidden="true" />
            </span>
          )}
          <RiCalendarLine
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
        </span>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={popoverRef}
                role="dialog"
                aria-label="Choose date"
                initial={{
                  opacity: 0,
                  y: coords.openUpward ? -6 : 6,
                  scale: 0.97,
                }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  y: coords.openUpward ? -4 : 4,
                  scale: 0.97,
                }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  transform: coords.openUpward ? "translateY(-100%)" : undefined,
                }}
                className="marketing-theme pointer-events-auto z-[60] w-72 rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() =>
                      setViewMonth((prev) => {
                        const d = new Date(prev.year, prev.month - 1, 1);
                        return { year: d.getFullYear(), month: d.getMonth() };
                      })
                    }
                    className="flex size-7 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <RiArrowLeftSLine className="size-4" aria-hidden="true" />
                  </button>

                  <span className="font-heading text-xs font-semibold text-foreground">
                    {monthLabel}
                  </span>

                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() =>
                      setViewMonth((prev) => {
                        const d = new Date(prev.year, prev.month + 1, 1);
                        return { year: d.getFullYear(), month: d.getMonth() };
                      })
                    }
                    className="flex size-7 items-center justify-center rounded-lg border border-border/70 bg-background/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <RiArrowRightSLine className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAYS.map((day) => (
                    <span
                      key={day}
                      className="py-1 font-mono text-[10px] font-medium text-muted-foreground"
                    >
                      {day}
                    </span>
                  ))}

                  {cells.map((cell) => {
                    const ymd = formatYmd(cell.date);
                    const isBeforeMin = Boolean(minDate && ymd < minDate);
                    const selected =
                      parsedValue !== null && isSameDay(cell.date, parsedValue);
                    const isToday = isSameDay(cell.date, today);
                    return (
                      <button
                        key={ymd}
                        type="button"
                        disabled={isBeforeMin}
                        onClick={() => {
                          if (isBeforeMin) return;
                          handleSelectDate(cell.date);
                        }}
                        aria-label={formatDisplayDate(cell.date)}
                        aria-pressed={selected}
                        className={cn(
                          "flex h-8 w-full items-center justify-center rounded-lg font-mono text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
                          cell.inCurrentMonth
                            ? "text-foreground"
                            : "text-muted-foreground/45",
                          isToday &&
                            !selected &&
                            "ring-1 ring-primary/50 text-primary font-semibold",
                          selected
                            ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                            : "hover:bg-muted"
                        )}
                      >
                        {cell.date.getDate()}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setOpen(false);
                    }}
                    className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectDate(new Date())}
                    className="rounded-md px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/10"
                  >
                    Today
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
