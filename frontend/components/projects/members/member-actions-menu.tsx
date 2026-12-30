"use client";

import * as React from "react";
import { createPortal } from "react-dom";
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
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const isSelf = member.user.id === currentUserId;
  const isTargetOwner = member.role === "project_owner";

  const canChangeRole =
    currentUserRole === "project_owner" && !isSelf && !isTargetOwner;

  const canRemove =
    !isSelf &&
    !isTargetOwner &&
    (currentUserRole === "project_owner" ||
      (currentUserRole === "project_admin" && member.role === "member"));

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 192;
    const estimatedHeight = canChangeRole && canRemove ? 96 : 52;
    const openUpward =
      window.innerHeight - rect.bottom < estimatedHeight + 12 &&
      rect.top > estimatedHeight + 12;

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(8, rect.right - menuWidth),
      openUpward,
    });
  }, [canChangeRole, canRemove]);

  React.useEffect(() => {
    if (!open) return;

    updatePosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const handleViewportChange = () => {
      setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [open, updatePosition]);

  if (!canChangeRole && !canRemove) {
    return (
      <span className="font-mono text-xs text-muted-foreground/60">—</span>
    );
  }

  return (
    <div className="relative inline-block">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => {
          if (!open) {
            updatePosition();
          }
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Actions for ${member.user.username}`}
      >
        <RiMore2Fill className="size-4" aria-hidden="true" />
      </Button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={menuRef}
                role="menu"
                aria-label={`Member actions for ${member.user.username}`}
                initial={{ opacity: 0, y: coords.openUpward ? -6 : 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUpward ? -4 : 4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  left: coords.left,
                  transform: coords.openUpward ? "translateY(-100%)" : undefined,
                }}
                className="z-50 w-48 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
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
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
