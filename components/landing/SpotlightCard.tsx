"use client";

import type { PointerEvent, ReactNode } from "react";

/**
 * Card with a soft highlight that follows the pointer. The position is fed to
 * CSS through custom properties, so no re-render happens on pointer moves.
 */
export default function SpotlightCard({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  return (
    <div className={`l-card l-spotlight ${className}`} onPointerMove={onPointerMove}>
      {children}
    </div>
  );
}
