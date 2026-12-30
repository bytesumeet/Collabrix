export function MembersTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-border bg-card"
      aria-label="Loading project members"
    >
      <div className="border-b border-border bg-muted/40 px-4 py-3">
        <div className="h-3.5 w-48 animate-pulse rounded bg-muted" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 px-4 py-3.5"
          >
            <div className="flex items-center gap-3">
              <div className="size-8 animate-pulse rounded-full bg-muted" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
                <div className="h-3 w-40 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
            <div className="h-5 w-24 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
