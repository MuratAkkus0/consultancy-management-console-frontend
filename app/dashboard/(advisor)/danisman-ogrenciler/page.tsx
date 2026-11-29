"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { getStudents } from "@/lib/advisorStore";
import type { StudentSummary } from "@/types/advisor";
import Link from "next/link";
import { Search, ArrowRight, Globe, GraduationCap, FileText, Clock } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";

const statusColors: Record<string, string> = {
  none: "bg-gray-100 text-gray-600",
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  accepted: "bg-blue-100 text-blue-700",
  visa: "bg-purple-100 text-purple-700",
};

const statusLabels: Record<string, string> = {
  none: "Başvuru Yok",
  pending: "İncelemede",
  approved: "Onaylandı",
  rejected: "Reddedildi",
  accepted: "Kabul Aldı",
  visa: "Vize Sürecinde",
};

export default function AdvisorStudents() {
  const t = useTranslations("advisorStudentsPage");
  const tPi = useTranslations("onboarding");
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | string>("all");

  useEffect(() => {
    getStudents().then(setStudents);
  }, []);

  const statuses = [...new Set(students.map((s) => s.latestStatus))];

  const filtered = students.filter((s) => {
    const nameMatch = search === "" ||
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.targetCountry.toLowerCase().includes(search.toLowerCase());
    const filterMatch = filter === "all" || s.latestStatus === filter;
    return nameMatch && filterMatch;
  });

  return (
    <div className="space-y-6">
      <PageTitle namespace="advisorStudentsPage" helpKey="advisorStudents" />

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === "all" ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("filterAll")}
          </button>
          {statuses.map((st) =>
            st && (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === st ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {statusLabels[st] ?? st}
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-sm">{t("noStudents")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <Link
              key={s.id}
              href={`/dashboard/danisman-ogrenciler/${s.id}`}
              className="group bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-orange-200 transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <span className="text-base font-bold text-orange-600">
                    {s.firstName?.[0] ?? ""}{s.lastName?.[0] ?? ""}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 group-hover:text-orange-600 transition-colors truncate">
                    {s.firstName} {s.lastName}
                  </h3>
                  <p className="text-xs text-gray-400 truncate">{s.email}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-orange-500 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 text-xs text-gray-500">
                {s.targetCountry && (
                  <span className="flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> {s.targetCountry}
                  </span>
                )}
                {s.targetEducationType && (
                  <span className="flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5" /> {tPi(`targetEducationOptions.${s.targetEducationType}`)}
                  </span>
                )}
                {s.applicationCount > 0 && (
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> {s.applicationCount} Başvuru
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${statusColors[s.latestStatus] ?? "bg-gray-100 text-gray-600"}`}>
                  {statusLabels[s.latestStatus] ?? s.latestStatus}
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-400">
                  <Clock className="w-3 h-3" />
                  {s.lastActivity
                    ? new Date(s.lastActivity).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })
                    : "–"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
