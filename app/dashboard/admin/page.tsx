"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import { getAdminInfo, getAdminStats, getAllStudents } from "@/lib/adminStore";
import type { AdminStats } from "@/types/admin";
import type { StudentData } from "@/types/advisor";
import { CalendarCheck, FileText, UserCheck, Users } from "lucide-react";
import EarningsChart from "@/components/dashboard/admin/EarningsChart";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import PageHead, { PrimaryAction } from "@/app/dashboard/_component/PageHead";
import StatTile from "@/app/dashboard/_component/StatTile";
import StatusPill from "@/app/dashboard/_component/StatusPill";
import Panel from "@/app/dashboard/_component/Panel";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import ErrorBanner from "@/app/dashboard/_component/ErrorBanner";
import { RowSkeletons, TileSkeletons } from "@/app/dashboard/_component/Skeleton";
import {
  AppointmentRows, ApplicationsTable, AttentionRow,
  type AppointmentRowData, type ApplicationRowData,
} from "@/app/dashboard/_component/OverviewLists";
import { formatToday, sortByDate } from "@/lib/dashboardFormat";

type StudentRow = StudentData & { advisorName: string };

export default function AdminOverview() {
  const t = useTranslations("adminOverviewPage");
  const td = useTranslations("dashboard");
  const { locale } = useLocale();
  const admin = getAdminInfo();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [error, setError] = useState(false);

  const fetchAll = useCallback(() => {
    getAdminStats().then(setStats).catch(() => setError(true));
    getAllStudents().then(setStudents).catch(() => setError(true));
  }, []);

  const load = useCallback(() => {
    setError(false);
    setStats(null);
    setStudents(null);
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const loading = !error && (!stats || !students);

  const appointments: AppointmentRowData[] = sortByDate(
    (students ?? []).flatMap((s) =>
      s.appointments
        .filter((a) => a.status === "upcoming")
        .map((a) => ({
          key: `${s.id}-${a.id}`,
          title: a.title,
          date: a.date,
          startTime: a.startTime,
          endTime: a.endTime,
          who: `${s.preInterview.firstName} ${s.preInterview.lastName}`,
          type: a.type,
          href: "/dashboard/admin/randevular",
        })),
    ),
  ).slice(0, 5);

  const applications: ApplicationRowData[] = (students ?? [])
    .flatMap((s) =>
      s.applications.map((a) => ({
        key: `${s.id}-${a.id}`,
        studentName: `${s.preInterview.firstName} ${s.preInterview.lastName}`,
        institution: a.institution,
        program: a.program,
        status: a.status,
        updated: a.lastUpdate,
      })),
    )
    .sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""))
    .slice(0, 5);

  const fullName = `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim();

  return (
    <div className="space-y-4 md:space-y-6" aria-busy={loading || undefined}>
      <PageHead
        title={t("title")}
        subtitle={`${t("greeting")} ${fullName} · ${formatToday(locale)}`}
        help={<PageHelp pageKey="overview" />}
        action={<PrimaryAction href="/dashboard/admin/ogrenciler">{t("assignStudent")}</PrimaryAction>}
      />

      {error && <ErrorBanner onRetry={load} />}

      {loading && <TileSkeletons />}
      {stats && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          <StatTile label={t("totalStudents")} value={stats.totalStudents} icon={Users}
            meta={`${stats.totalAdvisors} ${t("advisorsMeta")}`} />
          <StatTile label={t("pendingApplications")} value={stats.pendingApplications} icon={FileText}
            href="/dashboard/admin/basvurular" />
          <StatTile label={t("upcomingAppointments")} value={stats.upcomingAppointments} icon={CalendarCheck}
            href="/dashboard/admin/randevular" />
          <StatTile label={t("unassignedStudents")} value={stats.unassignedStudents} icon={UserCheck}
            href="/dashboard/admin/ogrenciler"
            meta={stats.unassignedStudents > 0 ? <StatusPill tone="warning">{t("actionNeeded")}</StatusPill> : undefined} />
        </div>
      )}

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[2fr_1fr]">
        <EarningsChart />
        <Panel title={t("attention")} busy={loading}>
          {loading && <RowSkeletons rows={3} />}
          {stats && stats.unassignedStudents === 0 && stats.pendingApplications === 0 && (
            <EmptyState inline title={td("states.allClear")} message={td("states.allClearText")} />
          )}
          {stats && (stats.unassignedStudents > 0 || stats.pendingApplications > 0) && (
            <ul>
              {stats.unassignedStudents > 0 && (
                <AttentionRow href="/dashboard/admin/ogrenciler" title={t("unassignedStudents")} count={stats.unassignedStudents} icon={UserCheck} />
              )}
              {stats.pendingApplications > 0 && (
                <AttentionRow href="/dashboard/admin/basvurular" title={t("pendingApplications")} count={stats.pendingApplications} icon={FileText} tone="info" />
              )}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[2fr_3fr]">
        <Panel title={t("upcomingAppointments")} href="/dashboard/admin/randevular" hrefLabel={t("viewAll")} busy={loading}>
          {loading && <RowSkeletons rows={4} />}
          {students && appointments.length === 0 && <EmptyState inline message={t("noAppointments")} />}
          {students && appointments.length > 0 && <AppointmentRows rows={appointments} />}
        </Panel>
        <Panel title={t("recentApplications")} href="/dashboard/admin/basvurular" hrefLabel={t("viewAll")} busy={loading}>
          {loading && <RowSkeletons rows={4} />}
          {students && applications.length === 0 && <EmptyState inline message={t("noApplications")} />}
          {students && applications.length > 0 && (
            <ApplicationsTable
              rows={applications}
              caption={t("recentApplications")}
              labels={{ student: t("colStudent"), program: t("colProgram"), status: t("colStatus"), updated: t("colUpdated") }}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}

