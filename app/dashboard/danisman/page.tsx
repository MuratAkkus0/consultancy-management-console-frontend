"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import { getAllStudentData, getAdvisorInfo, getAdvisorStats } from "@/lib/advisorStore";
import type { AdvisorStats } from "@/types/advisor";
import { Users, CalendarCheck, FileText, MessageSquare, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";
import PageHelp from "@/app/dashboard/_component/PageHelp";

const typeColors: Record<string, string> = {
  consulting: "bg-blue-100 text-blue-700",
  visa: "bg-purple-100 text-purple-700",
  language: "bg-emerald-100 text-emerald-700",
  application: "bg-amber-100 text-amber-700",
};

const appStatusBadge: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  interview: "bg-yellow-100 text-yellow-700",
  pending: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
};

export default function AdvisorDashboard() {
  const [stats, setStats] = useState<AdvisorStats | null>(null);
  const students = getAllStudentData();
  const advisor = getAdvisorInfo();
  const t = useTranslations("advisorOverviewPage");
  const { locale } = useLocale();

  const typeLabels: Record<string, string> = {
    consulting: t("appointmentTypes.consultation"),
    visa: t("appointmentTypes.visa"),
    language: t("appointmentTypes.language"),
    application: t("appointmentTypes.application"),
  };

  const appStatusLabels: Record<string, string> = {
    approved: t("applicationStatusLabels.accepted"),
    interview: t("applicationStatusLabels.interview"),
    pending: t("applicationStatusLabels.reviewing"),
    rejected: t("applicationStatusLabels.rejected"),
  };

  useEffect(() => {
    getAdvisorStats().then(setStats);
  }, []);

  const allAppointments = students.flatMap((s) =>
    s.appointments
      .filter((a) => a.status === "upcoming")
      .map((a) => ({
        ...a,
        studentName: `${s.preInterview.firstName} ${s.preInterview.lastName}`,
      }))
  ).sort((a, b) => {
    const parseDate = (d: string) => {
      const months: Record<string, number> = {
        Ocak: 0, Şubat: 1, Mart: 2, Nisan: 3, Mayıs: 4, Haziran: 5,
        Temmuz: 6, Ağustos: 7, Eylül: 8, Ekim: 9, Kasım: 10, Aralık: 11,
      };
      const parts = d.split(" ");
      if (parts.length < 3) return 0;
      return new Date(parseInt(parts[2]), months[parts[1]] ?? 0, parseInt(parts[0])).getTime();
    };
    return parseDate(a.date) - parseDate(b.date);
  }).slice(0, 5);

  const recentApplications = students.flatMap((s) =>
    s.applications.map((a) => ({
      ...a,
      studentName: `${s.preInterview.firstName} ${s.preInterview.lastName}`,
    }))
  ).sort((a, b) => {
    if (a.status === "pending" && b.status !== "pending") return -1;
    if (a.status !== "pending" && b.status === "pending") return 1;
    return 0;
  }).slice(0, 5);

  const statCards = stats
    ? [
        { key: "students", label: t("statStudents"), value: stats.totalStudents, icon: Users, accent: "bg-blue-500", iconBg: "bg-blue-100 text-blue-600" },
        { key: "appointments", label: t("statAppointments"), value: stats.upcomingAppointments, icon: CalendarCheck, accent: "bg-emerald-500", iconBg: "bg-emerald-100 text-emerald-600" },
        { key: "applications", label: t("statApplications"), value: stats.pendingApplications, icon: FileText, accent: "bg-amber-500", iconBg: "bg-amber-100 text-amber-600" },
        { key: "messages", label: t("statMessages"), value: stats.unreadMessages, icon: MessageSquare, accent: "bg-rose-500", iconBg: "bg-rose-100 text-rose-600" },
      ]
    : [];

  const firstName = advisor?.firstName ?? "";
  const lastName = advisor?.lastName ?? "";
  const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "D";

  const todayLabel = new Date().toLocaleDateString(
    locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-GB",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0 text-lg font-bold text-white">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">
            {t("greeting")} {firstName} {lastName}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{t("subtitle")}</p>
        </div>
        <div className="hidden sm:flex items-center text-sm text-gray-400 shrink-0">
          {todayLabel}
        </div>
        <PageHelp pageKey="advisorOverview" />
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {statCards.map((card) => (
            <div
              key={card.key}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 right-0 h-1 ${card.accent}`} />
              <div className="p-6 flex items-start justify-between">
                <div>
                  <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                  <p className="text-sm text-gray-500 mt-1">{card.label}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <card.icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              <h2 className="font-bold text-gray-900">{t("upcomingAppointments")}</h2>
            </div>
            <Link
              href="/dashboard/danisman-randevular"
              className="flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              {t("viewAll")} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {allAppointments.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">{t("noAppointments")}</div>
            ) : (
              allAppointments.map((apt) => (
                <div key={`${apt.studentName}-${apt.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{apt.title}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColors[apt.type]}`}>
                        {typeLabels[apt.type]}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {apt.studentName} · {apt.date} · {apt.startTime}-{apt.endTime}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" />
              <h2 className="font-bold text-gray-900">{t("recentStudents")}</h2>
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {recentApplications.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">{t("noApplications")}</div>
            ) : (
              recentApplications.map((app) => (
                <div key={`${app.studentName}-${app.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{app.institution}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${appStatusBadge[app.status]}`}>
                        {appStatusLabels[app.status]}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {app.studentName} · {app.program}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
