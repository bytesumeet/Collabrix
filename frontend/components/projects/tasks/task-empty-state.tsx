"use client";

import { RiAddLine, RiSearchLine, RiTaskLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";

interface TaskEmptyStateProps {
  hasFilters: boolean;
  canCreate: boolean;
  onCreateTask: () => void;
  onClearFilters: () => void;
}

export function TaskEmptyState({
  hasFilters,
  canCreate,
  onCreateTask,
  onClearFilters,
}: TaskEmptyStateProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <RiSearchLine className="size-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
          No matching tasks
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
          No tasks match your current search or filter criteria.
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <RiTaskLine className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
        No tasks yet
      </h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {canCreate
          ? "Create the first task to start organizing deliverables and tracking progress."
          : "No tasks have been created in this project yet."}
      </p>
      {canCreate && (
        <Button
          type="button"
          size="lg"
          onClick={onCreateTask}
          className="mt-5 h-10 gap-2 px-4 text-sm font-medium"
        >
          <RiAddLine className="size-4" aria-hidden="true" />
          <span>Create Task</span>
        </Button>
      )}
    </div>
  );
}
