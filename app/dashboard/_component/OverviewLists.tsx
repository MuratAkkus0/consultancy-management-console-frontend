'use client';

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/client";
import { formatDayShort, formatRelative, initialsOf } from "@/lib/dashboardFormat";
import StatusPill, { type PillTone } from "./StatusPill";

export interface AppointmentRowData {
  key: string;
  title: string;
  date: string;
  startTime: string;
  endTime?: string;
  who?: string;
  type?: string;
  href: string;
}

export function AppointmentRows({ rows }: { rows: AppointmentRowData[] }) {
  const { locale } = useLocale();
  const t = useTranslations("advisorOverviewPage");
  const typeLabels: Record<string, string> = {
    consulting: t("appointmentTypes.consultation"),
    visa: t("appointmentTypes.visa"),
    language: t("appointmentTypes.language"),
    application: t("appointmentTypes.application"),
  };
  return (
    <ul>
      {rows.map((r) => (
        <li key={r.key} className="flex min-h-16 items-center gap-4 border-b border-[#f1f2f4] px-4 py-3 last:border-0 md:px-5">
          <div className="w-16 shrink-0">
            <p className="text-sm font-semibold tabular-nums text-ink">{r.startTime}</p>
            <p className="text-xs text-muted">{formatDayShort(r.date, locale)}</p>
          </div>
          <div className="min-w-0 flex-1">
            <Link href={r.href} className="block truncate text-sm font-medium text-ink hover:text-primary-dark">
              {r.title}
            </Link>
            {(r.who || r.endTime) && (
              <p className="truncate text-[13px] text-muted">
                {[r.who, r.endTime ? `${r.startTime}-${r.endTime}` : ""].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          {r.type && typeLabels[r.type] && <StatusPill tone="neutral">{typeLabels[r.type]}</StatusPill>}
        </li>
      ))}
    </ul>
  );
}

export interface ApplicationRowData {
  key: string;
  studentName: string;
  institution: string;
  program: string;
  status: string;
  updated?: string;
}

const STATUS_TONE: Record<string, PillTone> = {
  approved: "success",
  interview: "warning",
  pending: "info",
  rejected: "danger",
};

export function ApplicationsTable({
  rows,
  caption,
  labels,
}: {
  rows: ApplicationRowData[];
  caption: string;
  labels: { student: string; program: string; status: string; updated?: string };
}) {
  const { locale } = useLocale();
  const t = useTranslations("advisorOverviewPage");
  const statusLabels: Record<string, string> = {
    approved: t("applicationStatusLabels.accepted"),
    interview: t("applicationStatusLabels.interview"),
    pending: t("applicationStatusLabels.reviewing"),
    rejected: t("applicationStatusLabels.rejected"),
  };
  const showUpdated = !!labels.updated;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start text-sm max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="max-md:sr-only">
          <tr className="text-xs font-medium text-muted">
            <th scope="col" className="px-5 py-3 text-start font-medium">{labels.student}</th>
            <th scope="col" className="px-5 py-3 text-start font-medium">{labels.program}</th>
            <th scope="col" className="px-5 py-3 text-start font-medium">{labels.status}</th>
            {showUpdated && <th scope="col" className="hidden px-5 py-3 text-start font-medium xl:table-cell">{labels.updated}</th>}
          </tr>
        </thead>
        <tbody className="max-md:block">
          {rows.map((r) => {
            const [first, ...rest] = r.studentName.split(" ");
            return (
              <tr key={r.key} className="border-t border-[#f1f2f4] hover:bg-[#fafbfa] max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:px-4 max-md:py-3">
                <td className="px-5 py-3 max-md:p-0">
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-medium text-primary-dark" aria-hidden="true">
                      {initialsOf(first, rest[rest.length - 1])}
                    </span>
                    <span className="font-medium text-ink">{r.studentName}</span>
                  </span>
                </td>
                <td className="px-5 py-3 max-md:order-3 max-md:col-span-2 max-md:p-0 max-md:ps-11">
                  <span className="block text-ink">{r.institution}</span>
                  <span className="block text-[13px] text-muted">{r.program}</span>
                </td>
                <td className="px-5 py-3 max-md:order-2 max-md:p-0">
                  <StatusPill tone={STATUS_TONE[r.status] ?? "neutral"}>{statusLabels[r.status] ?? r.status}</StatusPill>
                </td>
                {showUpdated && (
                  <td className="hidden px-5 py-3 text-[13px] text-muted xl:table-cell">{formatRelative(r.updated, locale)}</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AttentionRow({
  href, title, count, tone = "warning", icon: Icon,
}: { href: string; title: string; count: number; tone?: PillTone; icon: React.ElementType }) {
  return (
    <li className="border-b border-[#f1f2f4] last:border-0">
      <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-[#fafbfa] md:px-5">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-control ${tone === "warning" ? "bg-warning-bg text-warning-fg" : "bg-info-bg text-info-fg"}`} aria-hidden="true">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-ink">{title}</span>
        <span className="text-sm font-semibold tabular-nums text-ink">{count}</span>
        <ChevronRight className="size-4 text-muted-2" aria-hidden="true" />
      </Link>
    </li>
  );
}
