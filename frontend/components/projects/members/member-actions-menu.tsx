"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  RiMore2Fill,
  RiShieldUserLine,
  RiUserUnfollowLine,
} from "@remixicon/react";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";
import { Button } from "@/components/ui/button";
import type { ProjectMemberDetail, ProjectRole } from "@/types/dashboard";

interface MemberActionsMenuProps {
  member: ProjectMemberDetail;
  currentUserId?: string;
  currentUserRole?: ProjectRole;
  onChangeRole: (member: ProjectMemberDetail) => void;
  onRemoveMember: (member: ProjectMemberDetail) => void;
}

export function MemberActionsMenu({
  member,
  currentUserId,
  currentUserRole,
  onChangeRole,
  onRemoveMember,
}: MemberActionsMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const isSelf = member.user.id === currentUserId;
  const isTargetOwner = member.role === "project_owner";

  const canChangeRole =
    currentUserRole === "project_owner" && !isSelf && !isTargetOwner;

  const canRemove =
    !isSelf &&
    !isTargetOwner &&
    (currentUserRole === "project_owner" ||
      (currentUserRole === "project_admin" && member.role === "member"));

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!canChangeRole && !canRemove) {
    return (
      <span className="font-mono text-xs text-muted-foreground/60">—</span>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Actions for ${member.user.username}`}
      >
        <RiMore2Fill className="size-4" aria-hidden="true" />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={`Member actions for ${member.user.username}`}
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute right-0 z-40 mt-1.5 w-48 origin-top-right rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            {canChangeRole && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onChangeRole(member);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RiShieldUserLine
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <span>Change Role</span>
              </button>
            )}

            {canRemove && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onRemoveMember(member);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
              >
                <RiUserUnfollowLine className="size-4" aria-hidden="true" />
                <span>Remove Member</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
