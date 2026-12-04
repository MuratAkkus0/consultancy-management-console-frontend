"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Pencil } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ApiError } from "@/lib/api/client";
import { listPages } from "@/lib/api/siteContent";
import { editablePageKeys } from "@/lib/site-content/access";
import { CONTENT_LOCALES, isLegalPageKey } from "@/lib/site-content/constants";
import type { PageSummary } from "@/lib/site-content/types";
import { useContentSubject } from "./ui";
import { SITE_CONTENT_BASE, StatusBadge } from "./SiteContentNav";

export default function PageList() {
  const t = useTranslations("siteContent");
  const subject = useContentSubject();
  const [rows, setRows] = useState<PageSummary[] | null>(null);
  const [error, setError] = useState("");

  // A failed status request must not hide the pages (AKK-455): the list of
  // editable pages comes from the constants, only the per-locale status needs
  // the backend. Before, a backend without the site-content API (HTTP 404)
  // left a bare "Not found" and no pages at all.
  useEffect(() => {
    listPages()
      .then((res) => setRows(res.data))
      .catch((e) =>
        setError(
          e instanceof ApiError
            ? t("errors.listUnavailable").replace("{status}", String(e.status))
            : t("errors.load"),
        ),
      );
  }, [t]);

  const keys = editablePageKeys(subject);
  const statusOf = (pageKey: string, locale: string) =>
    rows?.find((r) => r.pageKey === pageKey && r.locale === locale)?.status ?? "missing";
  const updatedOf = (pageKey: string) => {
    const dates = (rows ?? []).filter((r) => r.pageKey === pageKey).map((r) => r.updatedAt).sort();
    return dates.length ? new Date(dates[dates.length - 1]).toLocaleString() : "—";
  };

  const statusCell = (pageKey: string, locale: string) => {
    if (rows) return <StatusBadge status={statusOf(pageKey, locale)} />;
    return error ? "—" : "…";
  };

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-xs uppercase text-gray-400">
            <tr>
              <th className="px-4 py-3">{t("pages.page")}</th>
              {CONTENT_LOCALES.map((locale) => (
                <th key={locale} className="px-4 py-3">{locale.toUpperCase()}</th>
              ))}
              <th className="px-4 py-3">{t("pages.updatedAt")}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {keys.map((pageKey) => (
              <tr key={pageKey} className="border-b border-gray-50 last:border-0">
                <td className="px-4 py-3 font-medium text-gray-900">
                  <span className="inline-flex items-center gap-2">
                    {t(`pageNames.${pageKey}`)}
                    {isLegalPageKey(pageKey) && (
                      <Lock className="h-3.5 w-3.5 text-gray-400" aria-label={t("pages.adminOnly")} />
                    )}
                  </span>
                </td>
                {CONTENT_LOCALES.map((locale) => (
                  <td key={locale} className="px-4 py-3">
                    {statusCell(pageKey, locale)}
                  </td>
                ))}
                <td className="px-4 py-3 text-gray-500">{rows ? updatedOf(pageKey) : error ? "—" : "…"}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`${SITE_CONTENT_BASE}/pages/${pageKey}`}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-orange-600 hover:bg-orange-50"
                  >
                    <Pencil className="h-4 w-4" /> {t("actions.edit")}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
