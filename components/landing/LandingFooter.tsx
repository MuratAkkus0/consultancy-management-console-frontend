"use client";

import Link from "next/link";
import { useTranslations } from "@/i18n/client";
import { LanguageSelect } from "./LandingHeader";
import { useLandingLocaleSwitch } from "./useLandingLocaleSwitch";

/** Footer of the marketing page: legal links (existing pages), language, imprint line. */
export default function LandingFooter() {
  const t = useTranslations("landing.footer");
  const { locale, switchLocale, isPending } = useLandingLocaleSwitch();

  const links = [
    { href: "/impressum", label: t("impressum") },
    { href: "/datenschutz", label: t("datenschutz") },
    { href: "/agb", label: t("agb") },
  ];

  return (
    <footer className="border-t border-slate-200 bg-white py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 text-sm text-slate-600 sm:px-8 md:flex-row">
        <p className="text-center md:text-left">{t("copyright")}</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-slate-900">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <span aria-hidden>{t("language")}</span>
            <LanguageSelect
              id="landing-footer-language"
              label={t("language")}
              locale={locale}
              disabled={isPending}
              dark={false}
              onChange={switchLocale}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
