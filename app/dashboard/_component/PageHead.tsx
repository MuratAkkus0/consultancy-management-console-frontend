import Link from "next/link";
import type { ReactNode } from "react";

export default function PageHead({
  title,
  subtitle,
  help,
  action,
}: {
  title: string;
  subtitle?: string;
  help?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold leading-7 tracking-[-0.01em] text-ink md:text-2xl md:leading-8">{title}</h1>
          {help}
        </div>
        {subtitle && <p className="mt-1 text-sm leading-5 text-muted">{subtitle}</p>}
      </div>
      {action && <div className="max-md:w-full [&>a]:max-md:w-full">{action}</div>}
    </div>
  );
}

export function PrimaryAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-medium text-white hover:bg-primary-dark"
    >
      {children}
    </Link>
  );
}
