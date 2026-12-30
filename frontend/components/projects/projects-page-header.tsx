"use client";

import { motion } from "motion/react";
import {
  RiAddLine,
  RiLayoutGridLine,
  RiListCheck,
  RiSearchLine,
} from "@remixicon/react";
import { SPRING_SNAPPY } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import type { ProjectRole } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export type RoleFilter = "all" | ProjectRole;
export type ViewMode = "grid" | "list";

interface ProjectsPageHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  roleFilter: RoleFilter;
  onRoleFilterChange: (role: RoleFilter) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onCreateProject: () => void;
}

const ROLE_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All Roles" },
  { value: "project_owner", label: "Project Owner" },
  { value: "project_admin", label: "Project Admin" },
  { value: "member", label: "Member" },
];

export function ProjectsPageHeader({
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  viewMode,
  onViewModeChange,
  onCreateProject,
}: ProjectsPageHeaderProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-primary uppercase">
            Projects
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            My Projects
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Manage and track all your projects in one place.
          </p>
        </div>

        <motion.div
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          transition={SPRING_SNAPPY}
          className="shrink-0"
        >
          <Button
            type="button"
            size="lg"
            onClick={onCreateProject}
            className="h-10 gap-2 px-4 text-sm font-medium shadow-xs"
          >
            <RiAddLine className="size-4" aria-hidden="true" />
            <span>Create Project</span>
          </Button>
        </motion.div>
      </div>

      {/* Controls Bar: Search, Role Filter, Grid/List Toggle */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search input */}
          <div className="relative flex-1 sm:max-w-xs">
            <RiSearchLine
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search projects"
              placeholder="Search projects..."
              className="flex h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </div>

          {/* Role filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {ROLE_OPTIONS.map((option) => {
              const isSelected = roleFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onRoleFilterChange(option.value)}
                  className={cn(
                    "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary/12 text-primary"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid / List View Toggle */}
        <div
          role="group"
          aria-label="View mode"
          className="inline-flex self-start rounded-lg border border-border bg-card p-1 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              viewMode === "grid"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <RiLayoutGridLine className="size-3.5" aria-hidden="true" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("list")}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              viewMode === "list"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <RiListCheck className="size-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>
      </div>
    </div>
  );
}
