"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import { getAllStudentData, getAdvisorInfo, getAdvisorStats } from "@/lib/advisorStore";
import type { AdvisorStats } from "@/types/advisor";
import { Users, CalendarCheck, FileText, MessageSquare } from "lucide-react";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import PageHead from "@/app/dashboard/_component/PageHead";
import StatTile from "@/app/dashboard/_component/StatTile";
import Panel from "@/app/dashboard/_component/Panel";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import ErrorBanner from "@/app/dashboard/_component/ErrorBanner";
import { RowSkeletons, TileSkeletons } from "@/app/dashboard/_component/Skeleton";
import {
  AppointmentRows, ApplicationsTable, AttentionRow,
  type AppointmentRowData, type ApplicationRowData,
} from "@/app/dashboard/_component/OverviewLists";
import { formatToday, sortByDate } from "@/lib/dashboardFormat";

export default function AdvisorDashboard() {
  const [stats, setStats] = useState<AdvisorStats | null>(null);
  const [error, setError] = useState(false);
  const advisor = getAdvisorInfo();
  const t = useTranslations("advisorOverviewPage");
  const td = useTranslations("dashboard");
  const { locale } = useLocale();

  const fetchAll = useCallback(() => {
    getAdvisorStats().then(setStats).catch(() => setError(true));
  }, []);

  const load = useCallback(() => {
    setError(false);
    setStats(null);
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const loading = !error && !stats;
  // Students are populated by getAdvisorStats() (ensureInitialized).
  const students = stats ? getAllStudentData() : [];

  const appointments: AppointmentRowData[] = sortByDate(
    students.flatMap((s) =>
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
          href: "/dashboard/danisman-randevular",
        })),
    ),
  ).slice(0, 5);

  const applications: ApplicationRowData[] = students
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
    .sort((a, b) => {
      if (a.status === "pending" && b.status !== "pending") return -1;
      if (a.status !== "pending" && b.status === "pending") return 1;
      return 0;
    })
    .slice(0, 5);

  const name = `${advisor?.firstName ?? ""} ${advisor?.lastName ?? ""}`.trim();
  const noTasks = !!stats && stats.pendingApplications === 0 && stats.unreadMessages === 0;

  return (
    <div className="space-y-4 md:space-y-6" aria-busy={loading || undefined}>
      <PageHead
        title={`${t("greeting")} ${name}`}
        subtitle={`${t("subtitle")} · ${formatToday(locale)}`}
        help={<PageHelp pageKey="advisorOverview" />}
      />

      {error && <ErrorBanner onRetry={load} />}

      {loading && <TileSkeletons />}
      {stats && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          <StatTile label={t("statStudents")} value={stats.totalStudents} icon={Users} href="/dashboard/danisman-ogrenciler" />
          <StatTile label={t("statAppointments")} value={stats.upcomingAppointments} icon={CalendarCheck} href="/dashboard/danisman-randevular" />
          <StatTile label={t("statApplications")} value={stats.pendingApplications} icon={FileText} href="/dashboard/basvurular" />
          <StatTile label={t("unreadMessages")} value={stats.unreadMessages} icon={MessageSquare} href="/dashboard/danisman-mesajlar" />
        </div>
      )}

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title={t("upcomingAppointments")} href="/dashboard/danisman-randevular" hrefLabel={t("viewAll")} busy={loading}>
          {loading && <RowSkeletons rows={4} />}
          {stats && appointments.length === 0 && <EmptyState inline message={t("noAppointments")} />}
          {stats && appointments.length > 0 && <AppointmentRows rows={appointments} />}
        </Panel>
        <Panel title={t("tasks")} busy={loading}>
          {loading && <RowSkeletons rows={3} />}
          {noTasks && <EmptyState inline title={td("states.allClear")} message={td("states.allClearText")} />}
          {stats && !noTasks && (
            <ul>
              {stats.pendingApplications > 0 && (
                <AttentionRow href="/dashboard/basvurular" title={t("taskReviewApplications")} count={stats.pendingApplications} icon={FileText} />
              )}
              {stats.unreadMessages > 0 && (
                <AttentionRow href="/dashboard/danisman-mesajlar" title={t("taskReplyMessages")} count={stats.unreadMessages} icon={MessageSquare} tone="info" />
              )}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={t("recentApplications")} href="/dashboard/basvurular" hrefLabel={t("viewAll")} busy={loading}>
        {loading && <RowSkeletons rows={4} />}
        {stats && applications.length === 0 && <EmptyState inline message={t("noApplications")} />}
        {stats && applications.length > 0 && (
          <ApplicationsTable
            rows={applications}
            caption={t("recentApplications")}
            labels={{ student: t("colStudent"), program: t("colProgram"), status: t("colStatus") }}
          />
        )}
      </Panel>
    </div>
  );
}
