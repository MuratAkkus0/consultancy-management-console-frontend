"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { getMyConsultant } from "@/lib/api/me";
import { MessageSquare } from "lucide-react";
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
      <div className="rounded-panel border border-line bg-surface p-4 shadow-panel md:p-5" aria-busy="true">
        <div className="flex items-center gap-4">
          <div className="skeleton size-12 rounded-full" aria-hidden="true" />
          <div className="space-y-2">
            <div className="skeleton h-4 w-40" aria-hidden="true" />
            <div className="skeleton h-3 w-28" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  if (!consultant) {
    return (
      <div className="rounded-panel border border-line bg-surface p-4 shadow-panel md:p-5">
        <div className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-neutral-bg" aria-hidden="true">
            <span className="text-lg font-semibold text-muted">?</span>
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">{t("notAssignedTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{t("notAssignedDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  const initials = `${consultant.firstName?.[0] ?? ""}${consultant.lastName?.[0] ?? ""}`.toUpperCase() || "?";

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-panel border border-line bg-surface p-4 shadow-panel md:p-5">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft" aria-hidden="true">
        <span className="text-base font-semibold text-primary-dark">{initials}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold text-ink">
          {t("label")}: {consultant.firstName} {consultant.lastName}
        </h2>
        <p className="truncate text-[13px] text-muted">{consultant.email}</p>
      </div>
      <Link
        href="/dashboard/messages"
        className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong bg-white px-4 text-sm font-medium text-ink hover:bg-canvas-app max-md:w-full max-md:justify-center"
      >
        <MessageSquare className="size-4" aria-hidden="true" />
        {t("sendMessage")}
      </Link>
    </div>
  );
}
