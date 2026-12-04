"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { scrollProgress } from "@/lib/landing";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

/**
 * Live `prefers-reduced-motion: reduce` flag. The server snapshot is `false`,
 * so the full (animated) markup is server-rendered and swapped for the
 * static variant on hydration when the user asks for reduced motion.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY).matches),
    () => false,
  );
}

/**
 * Writes the element's scroll progress (see {@link scrollProgress}) into the
 * `--p` CSS custom property on every animation frame the page scrolls, so the
 * visuals are computed by CSS without React re-renders. `onChange` is
 * optional for the few bits that need to know the value in JS.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { start, end, enabled = true, onChange }: {
    start: number;
    end: number;
    enabled?: boolean;
    onChange?: (progress: number) => void;
  },
) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const progress = scrollProgress(rect.top, rect.height, window.innerHeight, start, end);
      node.style.setProperty("--p", progress.toFixed(4));
      onChangeRef.current?.(progress);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, start, end, enabled]);
}
