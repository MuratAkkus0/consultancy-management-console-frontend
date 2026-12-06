"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "@/i18n/client";
import { isLocale, type Locale } from "@/i18n/config";
import { SITE_NAME } from "@/lib/site-config";
import { SiteNav, type NavLink } from "@/components/site-content/views/SiteChrome";

const LANGUAGE_OPTIONS: { value: Locale; label: string }[] = [
  { value: "tr", label: "Türkçe" },
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
];

export default function PublicHeader({ navLinks = [] }: { navLinks?: NavLink[] }) {
  const t = useTranslations("footer");
  const { locale, setLocale, isPending } = useLocale();

  return (
    // Fixed: the auth and legal pages below already reserve top spacing for a
    // header that overlays the content.
    <header className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="no-underline">
          <span className="text-2xl font-black tracking-tight text-primary-dark">
            {SITE_NAME}
          </span>
        </Link>

        <SiteNav links={navLinks} />

        <div>
          <label className="sr-only" htmlFor="public-language-select">
            {t("languageSelectLabel")}
          </label>
          <select
            id="public-language-select"
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700"
            value={locale}
            onChange={(event) => {
              if (isLocale(event.target.value)) setLocale(event.target.value);
            }}
            disabled={isPending}
            aria-busy={isPending}
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
