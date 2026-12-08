"use client"

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "@/i18n/client";
import { CalendarCheck, CreditCard, FileText, Upload, ChevronRight } from "lucide-react";
import { AdvisorCard } from "@/components/dashboard/AdvisorCard";
import PageTitleHead from "@/app/dashboard/_component/PageHead";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import { PrimaryAction } from "@/app/dashboard/_component/PageHead";
import StatTile from "@/app/dashboard/_component/StatTile";
import StatusPill from "@/app/dashboard/_component/StatusPill";
import Panel from "@/app/dashboard/_component/Panel";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import ErrorBanner from "@/app/dashboard/_component/ErrorBanner";
import { RowSkeletons, TileSkeletons } from "@/app/dashboard/_component/Skeleton";
import { AppointmentRows, type AppointmentRowData } from "@/app/dashboard/_component/OverviewLists";
import { getMyApplications } from "@/lib/api/applications";
import { getMyAppointments, type ApiAppointment } from "@/lib/api/appointments";
import { getMyRequiredDocuments, type ApiRequiredDocument } from "@/lib/api/documents";
import { getMyPayments } from "@/lib/api/payments";
import type { ApiPayment } from "@/types/crm";

function isUpcoming(a: ApiAppointment): boolean {
  if (a.status === "completed" || a.status === "cancelled") return false;
  return new Date(a.scheduledAt).getTime() >= Date.now();
}

function toRow(a: ApiAppointment): AppointmentRowData {
  const d = new Date(a.scheduledAt);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    key: a.id,
    title: a.title,
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    startTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    who: a.consultant ? `${a.consultant.firstName} ${a.consultant.lastName}` : undefined,
    href: "/dashboard/appointments",
  };
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const th = useTranslations("overviewPage.home");
  const { locale } = useLocale();
  void locale;

  const [applicationCount, setApplicationCount] = useState<number | null>(null);
  const [documents, setDocuments] = useState<ApiRequiredDocument[] | null>(null);
  const [appointments, setAppointments] = useState<ApiAppointment[] | null>(null);
  const [payments, setPayments] = useState<ApiPayment[] | null>(null);
  const [error, setError] = useState(false);

  const fetchAll = useCallback(() => {
    const fail = () => setError(true);
    getMyApplications(1, 1).then((res) => setApplicationCount(res.pagination.total)).catch(fail);
    getMyRequiredDocuments().then(setDocuments).catch(fail);
    getMyAppointments(1, 100).then(setAppointments).catch(fail);
    getMyPayments(1, 100).then((res) => setPayments(res.data)).catch(fail);
  }, []);

  const load = useCallback(() => {
    setError(false);
    setApplicationCount(null);
    setDocuments(null);
    setAppointments(null);
    setPayments(null);
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const loading = !error && (applicationCount === null || !documents || !appointments || !payments);
  const missing = (documents ?? []).filter((d) => !d.fulfilled);
  const upcoming = (appointments ?? []).filter(isUpcoming)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const pendingPayments = (payments ?? []).filter((p) => p.status === "pending");
  const ready = !loading && !error;

  return (
    <div className="space-y-4 md:space-y-6" aria-busy={loading || undefined}>
      <PageTitleHead
        title={t("welcome")}
        help={<PageHelp pageKey="memberOverview" />}
        action={missing.length > 0 ? <PrimaryAction href="/dashboard/documents">{th("uploadDocument")}</PrimaryAction> : undefined}
      />

      {error && <ErrorBanner onRetry={load} />}

      <AdvisorCard />

      {loading && <TileSkeletons />}
      {ready && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          <StatTile label={th("kpiApplications")} value={applicationCount ?? 0} icon={FileText} href="/dashboard/applications" />
          <StatTile label={th("kpiMissingDocs")} value={missing.length} icon={Upload} href="/dashboard/documents"
            meta={missing.length > 0 ? <StatusPill tone="warning">{th("missingDocument")}</StatusPill> : undefined} />
          <StatTile label={th("kpiAppointments")} value={upcoming.length} icon={CalendarCheck} href="/dashboard/appointments" />
          <StatTile label={th("kpiPayments")} value={pendingPayments.length} icon={CreditCard} href="/dashboard/payments" />
        </div>
      )}

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title={th("nextSteps")} busy={loading}>
          {loading && <RowSkeletons rows={3} />}
          {ready && missing.length === 0 && pendingPayments.length === 0 && (
            <EmptyState inline title={t("states.allClear")} message={t("states.allClearText")} />
          )}
          {ready && (missing.length > 0 || pendingPayments.length > 0) && (
            <ul>
              {missing.map((d) => (
                <StepRow key={d.id} href="/dashboard/documents" icon={Upload}
                  title={d.documentType?.name ?? th("missingDocument")} sub={th("missingDocument")} />
              ))}
              {pendingPayments.length > 0 && (
                <StepRow href="/dashboard/payments" icon={CreditCard}
                  title={th("pendingPayment")} sub={String(pendingPayments.length)} />
              )}
            </ul>
          )}
        </Panel>
        <Panel title={th("upcomingAppointments")} href="/dashboard/appointments" hrefLabel={th("viewAll")} busy={loading}>
          {loading && <RowSkeletons rows={3} />}
          {ready && upcoming.length === 0 && <EmptyState inline message={th("noAppointments")} />}
          {ready && upcoming.length > 0 && <AppointmentRows rows={upcoming.slice(0, 3).map(toRow)} />}
        </Panel>
      </div>

      <div className="rounded-panel border border-line bg-primary-soft p-4 md:p-5">
        <h2 className="text-sm font-semibold text-primary-dark">{t("quickTip")}</h2>
        <p className="mt-1 text-sm text-muted">{t("quickTipText")}</p>
      </div>
    </div>
  );
}

function StepRow({ href, icon: Icon, title, sub }: { href: string; icon: React.ElementType; title: string; sub: string }) {
  return (
    <li className="border-b border-[#f1f2f4] last:border-0">
      <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-[#fafbfa] md:px-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-warning-bg text-warning-fg" aria-hidden="true">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{title}</span>
          <span className="block truncate text-[13px] text-muted">{sub}</span>
        </span>
        <ChevronRight className="size-4 text-muted-2" aria-hidden="true" />
      </Link>
    </li>
  );
}
