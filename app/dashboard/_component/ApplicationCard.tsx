"use client";

import { Calendar, Info } from "lucide-react";
import { useTranslations } from "@/i18n/client";

interface Application {
  id: number;
  institution: string;
  program: string;
  location: string;
  status: "approved" | "interview" | "pending" | "rejected";
  applicationDate: string;
  nextInterview?: { date: string; time: string; platform: string; link?: string };
  lastUpdate?: string;
}

interface StatusConfig {
  label: string;
  color: string;
  badgeClass: string;
}

interface ApplicationCardProps {
  application: Application;
  status: StatusConfig;
  actions?: React.ReactNode;
}

const statusDot: Record<string, string> = {
  approved: "bg-green-500",
  interview: "bg-yellow-500",
  pending: "bg-blue-500",
  rejected: "bg-red-500",
};

export default function ApplicationCard({ application, status, actions }: ApplicationCardProps) {
  const t = useTranslations("applicationPage");

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        <div className={`w-1 self-stretch rounded-full shrink-0 ${statusDot[application.status] || "bg-gray-300"}`} />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-gray-900">{application.institution}</h3>
              <p className="text-gray-500 text-sm">{application.program}</p>
              <p className="text-xs text-gray-400 mt-0.5">{application.location}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className={`inline-flex items-center text-xs font-medium px-2 py-1 rounded-full ${status.badgeClass}`}>
                {status.label}
              </span>
              {actions}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {t("card.applicationDate")}: {application.applicationDate}
            </span>
          </div>

          {application.nextInterview && (
            <div className="mt-3 bg-yellow-50 rounded-lg p-3 flex items-center gap-3 flex-wrap text-sm">
              <Calendar className="w-4 h-4 text-yellow-600" />
              <span className="font-medium text-yellow-800">{t("card.upcomingInterview")}:</span>
              <span className="text-yellow-700">{application.nextInterview.date}, {application.nextInterview.time}</span>
              <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full">{application.nextInterview.platform}</span>
            </div>
          )}

          {application.lastUpdate && (
            <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
              <Info className="w-3.5 h-3.5" />
              <span>{application.lastUpdate}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
