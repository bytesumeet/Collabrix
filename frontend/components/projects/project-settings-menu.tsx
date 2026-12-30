"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { RiMore2Fill, RiSettings3Line } from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";

interface ProjectSettingsMenuProps {
  projectId: string;
}

export function ProjectSettingsMenu({ projectId }: ProjectSettingsMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const closeMenu = React.useCallback(() => {
    setOpen(false);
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
