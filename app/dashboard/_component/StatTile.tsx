import Link from "next/link";
import type { ReactNode } from "react";

interface StatTileProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  href?: string;
  meta?: ReactNode;
}

const BASE =
  "block min-h-[132px] rounded-panel border border-line bg-surface p-4 shadow-panel md:p-5";

export default function StatTile({ label, value, icon: Icon, href, meta }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium leading-[18px] text-muted">{label}</p>
        <span className="hidden size-8 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary min-[480px]:flex" aria-hidden="true">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold leading-8 tabular-nums text-ink md:text-[28px] md:leading-9">{value}</p>
      {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] leading-[18px] text-muted">{meta}</div>}
    </>
  );
  return href ? (
    <Link href={href} className={`${BASE} transition hover:border-line-strong hover:shadow-elevated`}>
      {body}
    </Link>
  ) : (
    <div className={BASE}>{body}</div>
  );
}
