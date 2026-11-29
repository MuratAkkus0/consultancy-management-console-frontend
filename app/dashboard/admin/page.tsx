"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import { getAdminInfo, getAdminStats } from "@/lib/adminStore";
import type { AdminStats } from "@/types/admin";
import { Users, UserCog } from "lucide-react";
import EarningsChart from "@/components/dashboard/admin/EarningsChart";
import PageHelp from "@/app/dashboard/_component/PageHelp";

export default function AdminOverview() {
  const t = useTranslations("adminOverviewPage");
  const { locale } = useLocale();
  const admin = getAdminInfo();
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    getAdminStats().then(setStats);
  }, []);

  const cards = stats
    ? [
        { key: "totalStudents", value: stats.totalStudents, icon: Users, accent: "bg-blue-500", iconBg: "bg-blue-100 text-blue-600" },
        { key: "totalAdvisors", value: stats.totalAdvisors, icon: UserCog, accent: "bg-purple-500", iconBg: "bg-purple-100 text-purple-600" },
      ]
    : [];

  const firstName = admin.firstName ?? "";
  const lastName = admin.lastName ?? "";
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase() || "A";

  const todayLabel = new Date().toLocaleDateString(
    locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-GB",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shrink-0 text-lg font-bold text-white">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900 truncate">{t("title")}</h1>
            <PageHelp pageKey="overview" />
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            {t("greeting")} {firstName} {lastName}
          </p>
        </div>
        <div className="hidden sm:flex items-center text-sm text-gray-400 shrink-0">
          {todayLabel}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {cards.map((card) => (
            <div
              key={card.key}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 right-0 h-1 ${card.accent}`} />
              <div className="p-7 flex items-start justify-between">
                <div>
                  <p className="text-4xl font-bold text-gray-900">{card.value}</p>
                  <p className="text-sm text-gray-500 mt-1.5">{t(card.key)}</p>
                </div>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <card.icon className="w-7 h-7" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Aylık Kazanç Grafiği */}
      <EarningsChart />
    </div>
  );
}
