"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  RiDeleteBinLine,
  RiEditLine,
  RiLoader4Line,
  RiMore2Fill,
  RiSettings3Line,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import { useDeleteProject } from "@/hooks/use-projects";
import type { ProjectRole } from "@/types/dashboard";

interface ProjectSettingsMenuProps {
  projectId: string;
  currentUserRole?: ProjectRole;
  onEditClick?: () => void;
}

export function ProjectSettingsMenu({
  projectId,
  currentUserRole,
  onEditClick,
}: ProjectSettingsMenuProps) {
  const [open, setOpen] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();
  const deleteMutation = useDeleteProject();

  const isOwner = currentUserRole === "project_owner";

  const closeMenu = React.useCallback(() => {
    setOpen(false);
    setConfirmingDelete(false);
  }, []);

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(projectId);
      setOpen(false);
      router.push("/projects");
    } catch {
      // Error can be retried or inspected via mutation state
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => (open ? closeMenu() : setOpen(true))}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Project actions menu"
      >
        <RiMore2Fill className="size-4" aria-hidden="true" />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Project actions"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute right-0 z-40 mt-2 w-56 origin-top-right rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            {onEditClick && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu();
                  onEditClick();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RiEditLine
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Edit Project</span>
              </button>
            )}

            <Link
              href={`/projects/${projectId}?tab=settings`}
              role="menuitem"
              onClick={closeMenu}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <RiSettings3Line
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <span>Project Settings</span>
            </Link>

            {isOwner && (
              <div className="mt-1 border-t border-border/70 pt-1">
                {!confirmingDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setConfirmingDelete(true)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <RiDeleteBinLine className="size-4" aria-hidden="true" />
                    <span>Delete Project</span>
                  </button>
                ) : (
                  <div className="space-y-2 rounded-lg bg-destructive/10 p-2.5">
                    <p className="text-[11px] font-medium text-destructive">
                      Delete this project permanently?
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        disabled={deleteMutation.isPending}
                        onClick={handleDelete}
                        className="flex-1 gap-1"
                      >
                        {deleteMutation.isPending && (
                          <RiLoader4Line className="size-3 animate-spin" />
                        )}
                        <span>Confirm</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={deleteMutation.isPending}
                        onClick={() => setConfirmingDelete(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
