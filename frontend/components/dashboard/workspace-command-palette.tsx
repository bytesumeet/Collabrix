"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  RiAlertLine,
  RiArrowRightLine,
  RiCloseLine,
  RiFolder3Line,
  RiRefreshLine,
  RiSearchLine,
  RiTaskLine,
  RiUserLine,
} from "@remixicon/react";
import { PROJECT_STATUS_LABELS } from "@/components/projects/project-card";
import { TaskPriorityBadge } from "@/components/projects/tasks/task-priority-badge";
import { TaskStatusBadge } from "@/components/projects/tasks/task-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWorkspaceSearch } from "@/hooks/use-search";
import { ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface FlatSearchItem {
  key: string;
  href: string;
}

export function WorkspaceCommandPalette() {
  const router = useRouter();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);

  const shortcutLabel = React.useSyncExternalStore(
    () => () => {},
    () =>
      typeof navigator !== "undefined" &&
      !/Mac|iPhone|iPad|iPod/i.test(navigator.platform)
        ? "Ctrl+K"
        : "⌘K",
    () => "⌘K"
  );

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  React.useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const searchQuery = useWorkspaceSearch(debouncedQuery, open);
  const projects = React.useMemo(
    () => searchQuery.data?.projects ?? [],
    [searchQuery.data]
  );
  const tasks = React.useMemo(
    () => searchQuery.data?.tasks ?? [],
    [searchQuery.data]
  );
  const members = React.useMemo(
    () => searchQuery.data?.members ?? [],
    [searchQuery.data]
  );

  const flatItems = React.useMemo<FlatSearchItem[]>(() => {
    const list: FlatSearchItem[] = [];
    for (const project of projects) {
      list.push({
        key: `project-${project.id}`,
        href: `/projects/${project.id}`,
      });
    }
    for (const task of tasks) {
      list.push({
        key: `task-${task.id}`,
        href: `/projects/${task.project.id}/tasks/${task.id}`,
      });
    }
    for (const member of members) {
      list.push({
        key: `member-${member.userId}`,
        href: `/projects/${member.project.id}/members`,
      });
    }
    return list;
  }, [projects, tasks, members]);

  const safeActiveIndex =
    flatItems.length > 0 ? Math.min(activeIndex, flatItems.length - 1) : 0;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setDebouncedQuery("");
      setActiveIndex(0);
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    } else {
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  };

  const navigateTo = (href: string) => {
    handleOpenChange(false);
    router.push(href);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatItems.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = flatItems[safeActiveIndex];
      if (target) {
        navigateTo(target.href);
      }
    }
  };

  const hasQuery = debouncedQuery.length > 0;
  const totalResults = flatItems.length;

  let runningIndex = 0;

  return (
    <>
      {/* Desktop trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => handleOpenChange(true)}
        aria-label="Search workspace"
        className="hidden items-center justify-between gap-2 rounded-lg border border-border bg-card/80 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-border/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:flex md:w-56 lg:w-64"
      >
        <span className="flex items-center gap-2">
          <RiSearchLine className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Search workspace...</span>
        </span>
        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {shortcutLabel}
        </kbd>
      </button>

      {/* Mobile trigger */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Search workspace"
        title="Search workspace"
        onClick={() => handleOpenChange(true)}
        className="text-muted-foreground hover:text-foreground md:hidden"
      >
        <RiSearchLine className="size-4" aria-hidden="true" />
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Search Workspace</DialogTitle>
            <DialogDescription>
              Search across your accessible projects, tasks, and teammates.
            </DialogDescription>
          </DialogHeader>

          {/* Search Input */}
          <div className="flex items-center gap-2.5 border-b border-border/70 px-4 py-3">
            <RiSearchLine
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search projects, tasks, or teammates..."
              aria-label="Search projects, tasks, or teammates"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  setDebouncedQuery("");
                  inputRef.current?.focus();
                }}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <RiCloseLine className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Results Area */}
          <div className="max-h-96 overflow-y-auto p-3">
            {!hasQuery ? (
              <div className="px-4 py-10 text-center">
                <p className="text-xs font-medium text-foreground">
                  Search across your workspace
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Type a keyword to find projects, tasks, or project members.
                </p>
              </div>
            ) : searchQuery.isPending ? (
              <div className="space-y-2 p-1" aria-label="Searching workspace">
                <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
                <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
              </div>
            ) : searchQuery.isError ? (
              <div className="p-6 text-center">
                <div className="mx-auto flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <RiAlertLine className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs text-destructive">
                  {searchQuery.error instanceof ApiClientError
                    ? searchQuery.error.message
                    : "Unable to search workspace."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => void searchQuery.refetch()}
                  className="mt-3 gap-1.5"
                >
                  <RiRefreshLine className="size-3" aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : totalResults === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  No results found
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  No accessible projects, tasks, or members matched &ldquo;
                  {debouncedQuery}&rdquo;.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {projects.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="px-2 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Projects ({projects.length})
                    </p>
                    <ul className="space-y-1">
                      {projects.map((project) => {
                        const idx = runningIndex++;
                        const isActive = idx === safeActiveIndex;
                        return (
                          <li key={project.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() =>
                                navigateTo(`/projects/${project.id}`)
                              }
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                isActive
                                  ? "bg-primary/10 text-foreground"
                                  : "hover:bg-muted/60"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                  <RiFolder3Line
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-foreground">
                                    {project.title}
                                  </p>
                                  {project.description && (
                                    <p className="truncate text-[11px] text-muted-foreground">
                                      {project.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                                  {PROJECT_STATUS_LABELS[project.status]}
                                </span>
                                <RiArrowRightLine
                                  className="size-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {tasks.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="px-2 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Tasks ({tasks.length})
                    </p>
                    <ul className="space-y-1">
                      {tasks.map((task) => {
                        const idx = runningIndex++;
                        const isActive = idx === safeActiveIndex;
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() =>
                                navigateTo(
                                  `/projects/${task.project.id}/tasks/${task.id}`
                                )
                              }
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                isActive
                                  ? "bg-primary/10 text-foreground"
                                  : "hover:bg-muted/60"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                  <RiTaskLine
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-foreground">
                                    {task.title}
                                  </p>
                                  <p className="truncate font-mono text-[10px] text-muted-foreground">
                                    {task.project.title}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <TaskPriorityBadge priority={task.priority} />
                                <TaskStatusBadge status={task.status} />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {members.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="px-2 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Members ({members.length})
                    </p>
                    <ul className="space-y-1">
                      {members.map((member) => {
                        const idx = runningIndex++;
                        const isActive = idx === safeActiveIndex;
                        return (
                          <li key={member.userId}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() =>
                                navigateTo(
                                  `/projects/${member.project.id}/members`
                                )
                              }
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                isActive
                                  ? "bg-primary/10 text-foreground"
                                  : "hover:bg-muted/60"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                                  <RiUserLine
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-xs font-semibold text-foreground">
                                    @{member.username}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {member.email}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                                  {member.project.title}
                                </span>
                                <RiArrowRightLine
                                  className="size-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer hints */}
          <div className="flex items-center justify-between border-t border-border/70 bg-muted/30 px-4 py-2 font-mono text-[10px] text-muted-foreground">
            <span>↑↓ Navigate · Enter Open</span>
            <span>Esc Close</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
