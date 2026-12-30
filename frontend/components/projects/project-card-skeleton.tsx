interface ProjectCardSkeletonProps {
  layoutMode?: "grid" | "list";
  count?: number;
}

export function ProjectCardSkeleton({
  layoutMode = "grid",
  count = 6,
}: ProjectCardSkeletonProps) {
  const items = Array.from({ length: count }, (_, idx) => idx);

  if (layoutMode === "list") {
    return (
      <div className="space-y-3" aria-label="Loading projects">
        {items.map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl border border-border bg-card/70 p-5"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading projects"
    >
      {items.map((item) => (
        <div
          key={item}
          className="h-44 animate-pulse rounded-2xl border border-border bg-card/70 p-5"
        />
      ))}
    </div>
  );
}
