"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { getMyConsultant } from "@/lib/api/me";
import { MessageSquare, Loader2 } from "lucide-react";
import Link from "next/link";

interface ConsultantInfo {
  firstName: string;
  lastName: string;
  email: string;
}

export function AdvisorCard() {
  const t = useTranslations("overviewPage.advisor");
  const [consultant, setConsultant] = useState<ConsultantInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyConsultant()
      .then((res) => {
        if (res?.consultant) {
          setConsultant({
            firstName: res.consultant.firstName,
            lastName: res.consultant.lastName,
            email: res.consultant.email,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-center py-2">
          <Loader2 className="w-5 h-5 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (!consultant) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
            <span className="text-xl font-bold text-gray-400">?</span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{t("notAssignedTitle")}</h3>
            <p className="text-sm text-gray-500 mt-1">{t("notAssignedDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  const initials = `${consultant.firstName?.[0] ?? ""}${consultant.lastName?.[0] ?? ""}` || "?";

  return (
    <div className="relative bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary-light flex items-center justify-center shrink-0">
          <span className="text-xl font-bold text-primary-dark">{initials}</span>
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900">
            {consultant.firstName} {consultant.lastName}
          </h3>
          <p className="text-sm font-medium text-primary-dark">Danışman</p>
          <p className="text-xs text-gray-400 mt-0.5">{consultant.email}</p>
        </div>
      </div>
      <Link
        href="/dashboard/messages"
        className="absolute top-4 right-4 p-2 text-gray-400 hover:text-primary hover:bg-primary-soft rounded-lg transition-colors"
        title="Mesaj Gönder"
      >
        <MessageSquare className="w-5 h-5" />
      </Link>
    </div>
  );
}
