"use client";

import { RiAddLine, RiFolder3Line, RiSearchLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";

interface ProjectEmptyStateProps {
  hasFilters: boolean;
  onCreateProject: () => void;
  onClearFilters: () => void;
}

export function ProjectEmptyState({
  hasFilters,
  onCreateProject,
  onClearFilters,
}: ProjectEmptyStateProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <RiSearchLine className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-base font-semibold text-foreground">
          No matching projects
        </h2>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
          No projects match your current search query or role filter. Try
          adjusting or clearing your filters.
        </p>
        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={onClearFilters}
          className="mt-5"
        >
          Clear filters
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <RiFolder3Line className="size-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-base font-semibold text-foreground">
        No projects yet
      </h2>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
        Create your first project to organize tasks, invite teammates, and track
        progress together.
      </p>
      <Button
        type="button"
        size="lg"
        onClick={onCreateProject}
        className="mt-5 h-10 gap-2 px-4 text-sm font-medium"
      >
        <RiAddLine className="size-4" aria-hidden="true" />
        <span>Create Project</span>
      </Button>
    </div>
  );
}
