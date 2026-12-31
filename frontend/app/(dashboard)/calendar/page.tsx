import dynamic from "next/dynamic";

export const instant = false;

const CalendarView = dynamic(
  () =>
    import("@/components/calendar/calendar-view").then(
      (mod) => mod.CalendarView
    ),
  {
    loading: () => (
      <div className="space-y-6" aria-label="Loading calendar">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 animate-pulse rounded-2xl border border-border bg-card/60" />
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-card/60" />
      </div>
    ),
  }
);

export default function CalendarPage() {
  return <CalendarView />;
}
