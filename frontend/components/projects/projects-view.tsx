"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiRefreshLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";
import { ProjectCardSkeleton } from "@/components/projects/project-card-skeleton";
import { ProjectEmptyState } from "@/components/projects/project-empty-state";
import { ProjectGrid } from "@/components/projects/project-grid";
import { ProjectList } from "@/components/projects/project-list";
import {
  ProjectsPageHeader,
  type RoleFilter,
  type ViewMode,
} from "@/components/projects/projects-page-header";
import { Button } from "@/components/ui/button";
import { useProjects } from "@/hooks/use-projects";

export function ProjectsView() {
  const projectsQuery = useProjects();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all");
  const [viewMode, setViewMode] = React.useState<ViewMode>("grid");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [createdNotice, setCreatedNotice] = React.useState<string | null>(null);

  const filteredProjects = React.useMemo(() => {
    const projects = projectsQuery.data ?? [];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesRole =
        roleFilter === "all" || project.role === roleFilter;
      const matchesSearch =
        !normalizedQuery ||
        project.title.toLowerCase().includes(normalizedQuery) ||
        (project.description?.toLowerCase().includes(normalizedQuery) ?? false);

      return matchesRole && matchesSearch;
    });
  }, [projectsQuery.data, searchQuery, roleFilter]);

  const hasFilters = searchQuery.trim().length > 0 || roleFilter !== "all";

  return (
    <div className="space-y-6">
      <ProjectsPageHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onCreateProject={() => setDialogOpen(true)}
      />

      <AnimatePresence>
        {createdNotice && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground"
          >
            <div className="flex items-center gap-2">
              <RiCheckboxCircleLine
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{createdNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCreatedNotice(null)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RiCloseLine className="size-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {projectsQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2">
            <RiAlertLine className="size-4 shrink-0" aria-hidden="true" />
            <span>Unable to load your projects. Please try again.</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void projectsQuery.refetch()}
            className="gap-1.5 border-destructive/30 bg-background text-foreground hover:bg-muted"
          >
            <RiRefreshLine className="size-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {projectsQuery.isPending ? (
        <ProjectCardSkeleton layoutMode={viewMode} />
      ) : !projectsQuery.isError && filteredProjects.length === 0 ? (
        <ProjectEmptyState
          hasFilters={hasFilters}
          onCreateProject={() => setDialogOpen(true)}
          onClearFilters={() => {
            setSearchQuery("");
            setRoleFilter("all");
          }}
        />
      ) : !projectsQuery.isError ? (
        viewMode === "grid" ? (
          <ProjectGrid projects={filteredProjects} />
        ) : (
          <ProjectList projects={filteredProjects} />
        )
      ) : null}

      <CreateProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(title) =>
          setCreatedNotice(`Project "${title}" created successfully.`)
        }
      />
    </div>
  );
}
