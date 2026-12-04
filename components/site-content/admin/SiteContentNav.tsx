"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "@/i18n/client";

export const SITE_CONTENT_BASE = "/dashboard/site-content";

const TABS = [
  { key: "pages", href: SITE_CONTENT_BASE },
  { key: "blog", href: `${SITE_CONTENT_BASE}/blog` },
  { key: "categories", href: `${SITE_CONTENT_BASE}/categories` },
  { key: "authors", href: `${SITE_CONTENT_BASE}/authors` },
] as const;

export default function SiteContentNav() {
  const t = useTranslations("siteContent");
  const pathname = usePathname();
  const active = (href: string) =>
    href === SITE_CONTENT_BASE
      ? pathname === href || pathname.startsWith(`${href}/pages`)
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-500">{t("description")}</p>
      </div>
      <nav aria-label={t("title")} className="flex gap-1 overflow-x-auto border-b border-gray-200">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={active(tab.href) ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              active(tab.href) ? "border-orange-500 text-orange-600" : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            {t(`tabs.${tab.key}`)}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function StatusBadge({ status }: { status: "draft" | "published" | "missing" }) {
  const t = useTranslations("siteContent.status");
  const styles = {
    published: "bg-green-100 text-green-700",
    draft: "bg-amber-100 text-amber-700",
    missing: "bg-gray-100 text-gray-500",
  } as const;
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[status]}`}>{t(status)}</span>
  );
}
