import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

interface PanelProps {
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  children: ReactNode;
  className?: string;
  busy?: boolean;
}

export default function Panel({ title, subtitle, href, hrefLabel, children, className = "", busy }: PanelProps) {
  return (
    <section aria-busy={busy || undefined} className={`min-w-0 rounded-panel border border-line bg-surface shadow-panel ${className}`}>
      <div className="flex min-h-[60px] items-center justify-between gap-3 border-b border-line px-4 py-2 md:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold leading-6 text-ink">{title}</h2>
          {subtitle && <p className="text-[13px] leading-[18px] text-muted">{subtitle}</p>}
        </div>
        {href && hrefLabel && (
          <Link
            href={href}
            className="-me-2 flex min-h-11 shrink-0 items-center gap-1 rounded-control px-3 text-sm font-medium text-primary-dark hover:bg-primary-soft"
          >
            {hrefLabel} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="py-2">{children}</div>
    </section>
  );
}
