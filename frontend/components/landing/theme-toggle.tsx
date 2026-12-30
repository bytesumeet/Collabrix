"use client";

import { AnimatePresence, motion } from "motion/react";
import { RiMoonLine, RiSunLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";
import { EASE_OUT_EXPO } from "@/components/landing/motion-primitives";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="relative overflow-hidden text-muted-foreground hover:text-foreground"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? "sun" : "moon"}
          initial={{ opacity: 0, rotate: -30, scale: 0.75 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 30, scale: 0.75 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="inline-flex items-center justify-center"
        >
          {isDark ? (
            <RiSunLine className="size-4" aria-hidden="true" />
          ) : (
            <RiMoonLine className="size-4" aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
