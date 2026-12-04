"use client";

import { useEffect, useRef, useState } from "react";
import { countAt } from "@/lib/landing";

const DURATION_MS = 1400;

/**
 * Number that counts up from 0 once it scrolls into view. The server renders
 * the final value (crawlers, no-JS and reduced-motion users see it as is);
 * the count only runs when motion is allowed.
 */
export default function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;
        started = true;
        observer.disconnect();
        const startedAt = performance.now();
        const tick = (now: number) => {
          const elapsed = now - startedAt;
          setDisplay(countAt(value, elapsed, DURATION_MS));
          if (elapsed < DURATION_MS) frame = requestAnimationFrame(tick);
        };
        setDisplay(0);
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
