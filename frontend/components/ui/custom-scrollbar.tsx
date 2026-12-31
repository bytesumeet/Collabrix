"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface CustomScrollbarProps {
  containerRef: React.RefObject<HTMLElement | null>;
}

export function CustomScrollbar({ containerRef }: CustomScrollbarProps) {
  const [thumb, setThumb] = React.useState<{
    visible: boolean;
    heightPct: number;
    topPct: number;
  }>({ visible: false, heightPct: 0, topPct: 0 });
  const [active, setActive] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);

  const trackRef = React.useRef<HTMLDivElement>(null);
  const idleTimerRef = React.useRef<number | null>(null);
  const dragStartRef = React.useRef<{ y: number; scrollTop: number } | null>(
    null
  );

  const measure = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 1) {
      setThumb({ visible: false, heightPct: 0, topPct: 0 });
      return;
    }

    const rawHeightPct = (clientHeight / scrollHeight) * 100;
    const heightPct = Math.max(rawHeightPct, 10);
    const maxScroll = scrollHeight - clientHeight;
    const progress = maxScroll > 0 ? scrollTop / maxScroll : 0;
    const topPct = progress * (100 - heightPct);

    setThumb({ visible: true, heightPct, topPct });
  }, [containerRef]);

  const bumpActivity = React.useCallback(() => {
    setActive(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setActive(false);
    }, 1100);
  }, []);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    measure();

    const handleScroll = () => {
      measure();
      bumpActivity();
    };

    el.addEventListener("scroll", handleScroll, { passive: true });
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
    if (el.firstElementChild) {
      resizeObserver.observe(el.firstElementChild);
    }
    window.addEventListener("resize", measure);

    return () => {
      el.removeEventListener("scroll", handleScroll);
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [containerRef, measure, bumpActivity]);

  React.useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (event: MouseEvent) => {
      const el = containerRef.current;
      const track = trackRef.current;
      const start = dragStartRef.current;
      if (!el || !track || !start) return;

      const trackHeight = track.clientHeight;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (trackHeight <= 0 || maxScroll <= 0) return;

      const thumbPx = (thumb.heightPct / 100) * trackHeight;
      const usableTrack = Math.max(trackHeight - thumbPx, 1);
      const deltaY = event.clientY - start.y;
      const scrollDelta = (deltaY / usableTrack) * maxScroll;

      el.scrollTo({
        top: Math.min(Math.max(0, start.scrollTop + scrollDelta), maxScroll),
        behavior: "instant",
      });
    };

    const handleMouseUp = () => {
      setDragging(false);
      dragStartRef.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging, containerRef, thumb.heightPct]);

  if (!thumb.visible) return null;

  const handleThumbMouseDown = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const el = containerRef.current;
    if (!el) return;
    dragStartRef.current = { y: event.clientY, scrollTop: el.scrollTop };
    setDragging(true);
    setActive(true);
  };

  const handleTrackClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    const track = trackRef.current;
    if (!el || !track) return;
    const rect = track.getBoundingClientRect();
    const clickRatio = Math.min(
      Math.max((event.clientY - rect.top) / rect.height, 0),
      1
    );
    const maxScroll = el.scrollHeight - el.clientHeight;
    el.scrollTo({ top: clickRatio * maxScroll, behavior: "smooth" });
    bumpActivity();
  };

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      onClick={handleTrackClick}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => {
        if (!dragging) setActive(false);
      }}
      className="absolute top-2 right-1.5 bottom-2 z-20 hidden w-2.5 cursor-pointer select-none lg:block"
    >
      <motion.div
        onMouseDown={handleThumbMouseDown}
        animate={{
          opacity: dragging || active ? 0.95 : 0.45,
          scaleX: dragging || active ? 1.15 : 1,
        }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        style={{
          height: `${thumb.heightPct}%`,
          top: `${thumb.topPct}%`,
        }}
        className={cn(
          "absolute right-0.5 w-1.5 origin-right rounded-full transition-colors duration-150",
          dragging
            ? "bg-zinc-500/80 dark:bg-zinc-400/75"
            : active
              ? "bg-zinc-400/60 dark:bg-zinc-500/65"
              : "bg-zinc-400/35 dark:bg-zinc-600/45"
        )}
      />
    </div>
  );
}
