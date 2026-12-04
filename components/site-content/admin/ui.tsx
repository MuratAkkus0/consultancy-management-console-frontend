"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import type { ContentAccessSubject } from "@/lib/site-content/access";

// Shared pieces of the "Site content" area. Kept apart from the guard so the
// screens do not import the session client.

export const ContentSubjectContext = createContext<ContentAccessSubject | null>(null);

/** The allowed user inside SiteContentGuard. */
export function useContentSubject(): ContentAccessSubject | null {
  return useContext(ContentSubjectContext);
}

export function Forbidden() {
  const t = useTranslations("siteContent.forbidden");
  return (
    <div role="alert" className="mx-auto max-w-lg rounded-xl border border-gray-100 bg-white p-10 text-center shadow-sm">
      <ShieldAlert className="mx-auto h-10 w-10 text-red-400" aria-hidden="true" />
      <p className="mt-4 text-sm font-semibold text-gray-400">403</p>
      <h1 className="mt-1 text-xl font-bold text-gray-900">{t("title")}</h1>
      <p className="mt-2 text-sm text-gray-500">{t("description")}</p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
      >
        {t("back")}
      </Link>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16" aria-busy="true">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
    </div>
  );
}
