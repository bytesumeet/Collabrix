"use client";

import { RiSearchLine, RiTeamLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";

interface MembersEmptyStateProps {
  hasFilters: boolean;
  onClearFilters: () => void;
}

export function MembersEmptyState({
  hasFilters,
  onClearFilters,
}: MembersEmptyStateProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <RiSearchLine className="size-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
          No matching members
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
          No project members match your search query or role filter.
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
        <RiTeamLine className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
        No project members found
      </h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
        Invite collaborators to start working together on this project.
      </p>
    </div>
  );
}
