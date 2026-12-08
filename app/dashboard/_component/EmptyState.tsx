'use client';

import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  message: string;
  title?: string;
  action?: ReactNode;
  /** Compact (inside a panel) vs. standalone card. */
  inline?: boolean;
}

export default function EmptyState({ message, title, action, inline = false }: EmptyStateProps) {
  return (
    <div className={inline ? "px-5 py-8 text-center" : "rounded-panel border border-line bg-surface p-12 text-center"}>
      <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-control bg-neutral-bg text-muted" aria-hidden="true">
        <Inbox className="size-5" />
      </span>
      {title && <p className="text-sm font-medium text-ink">{title}</p>}
      <p className="mx-auto max-w-[32ch] text-[13px] leading-[18px] text-muted">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
