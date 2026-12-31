export const WEEKDAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export interface CalendarDayCell {
  date: Date;
  dateKey: string;
  inCurrentMonth: boolean;
}

export function buildMonthGrid(year: number, month: number): CalendarDayCell[] {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const start = new Date(year, month, 1 - startWeekday);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i
    );
    cells.push({
      date,
      dateKey: toDateKey(date),
      inCurrentMonth: date.getMonth() === month,
    });
  }
  return cells;
}

export function buildWeekDays(anchorDate: Date): CalendarDayCell[] {
  const weekday = anchorDate.getDay();
  const weekStart = addDays(anchorDate, -weekday);
  const days: CalendarDayCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const date = addDays(weekStart, i);
    days.push({
      date,
      dateKey: toDateKey(date),
      inCurrentMonth: date.getMonth() === anchorDate.getMonth(),
    });
  }
  return days;
}

export function formatMonthHeading(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWeekHeading(anchorDate: Date): string {
  const days = buildWeekDays(anchorDate);
  const start = days[0].date;
  const end = days[6].date;
  const startFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(start);
  const endFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(end);
  return `${startFmt} – ${endFmt}`;
}

export function formatFullDateLabel(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
