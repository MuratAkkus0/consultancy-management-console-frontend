"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import FilterStats from "@/app/dashboard/_component/FilterStats";
import ApplicationCard from "@/app/dashboard/_component/ApplicationCard";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import { getAllMyApplications, type ApiApplication } from "@/lib/api/applications";

const statusStyles: Record<string, { color: string; bg: string; badgeClass: string }> = {
  approved: { color: "text-green-600", bg: "bg-green-100", badgeClass: "bg-green-100 text-green-700" },
  interview: { color: "text-yellow-600", bg: "bg-yellow-100", badgeClass: "bg-yellow-100 text-yellow-700" },
  pending: { color: "text-blue-600", bg: "bg-blue-100", badgeClass: "bg-blue-100 text-blue-700" },
  rejected: { color: "text-red-600", bg: "bg-red-100", badgeClass: "bg-red-100 text-red-700" },
};

const filterColorMap: Record<string, string> = {
  all: "text-primary-orange",
  approved: "text-green-600",
  pending: "text-blue-600",
  interview: "text-yellow-600",
  rejected: "text-red-600",
};

function mapStatus(status: string): "approved" | "interview" | "pending" | "rejected" {
  if (status === "accepted") return "approved";
  if (status === "rejected") return "rejected";
  return "pending";
}

export default function ApplicationsPage() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [applications, setApplications] = useState<ApiApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = useTranslations("applicationPage");

  useEffect(() => {
    getAllMyApplications()
      .then(setApplications)
      .catch((e) => {
        console.error("Failed to load applications:", e);
        setError("Başvurular yüklenirken hata oluştu.");
      })
      .finally(() => setLoading(false));
  }, []);

  const filters = ["all", "approved", "pending", "interview", "rejected"].map((key) => ({
    key,
    label: t(`filters.${key}`),
    color: filterColorMap[key],
  }));

  const stats = {
    all: applications.length,
    approved: applications.filter((a) => mapStatus(a.status) === "approved").length,
    interview: 0,
    pending: applications.filter((a) => mapStatus(a.status) === "pending").length,
    rejected: applications.filter((a) => mapStatus(a.status) === "rejected").length,
  };

  const filteredApplications = applications.filter(
    (app) => activeFilter === "all" || mapStatus(app.status) === activeFilter
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <PageTitle namespace="applicationPage" helpKey="memberApplications" />
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle namespace="applicationPage" helpKey="memberApplications" />

      {error ? (
        <div className="bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 p-4">{error}</div>
      ) : (
        <>
          <FilterStats
            filters={filters}
            stats={stats}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />

          {filteredApplications.length === 0 ? (
            <EmptyState message={t("empty.noApplications")} />
          ) : (
            <div className="space-y-4">
              {filteredApplications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={{
                    id: Number(application.id.replace(/-/g, "").slice(0, 8)),
                    institution: application.universityName ?? "",
                    program: application.targetProgram ?? "",
                    location: [application.targetCity, application.targetState].filter(Boolean).join(", "),
                    status: mapStatus(application.status),
                    applicationDate: application.createdAt?.split("T")[0] ?? "",
                    lastUpdate: application.updatedAt?.split("T")[0],
                  }}
                  status={{
                    label: t(`statuses.${mapStatus(application.status)}`),
                    ...statusStyles[mapStatus(application.status)],
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
