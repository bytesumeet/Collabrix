export function InvitationSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading invitations">
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={idx}
          className="h-24 animate-pulse rounded-2xl border border-border bg-card/70 p-5"
        />
      ))}
    </div>
  );
}
