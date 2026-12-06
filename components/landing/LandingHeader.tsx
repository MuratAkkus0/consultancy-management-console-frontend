"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { isLocale, type Locale } from "@/i18n/config";
import { useLandingLocaleSwitch } from "./useLandingLocaleSwitch";

const LANGUAGE_OPTIONS: { value: Locale; label: string }[] = [
  { value: "de", label: "DE" },
  { value: "en", label: "EN" },
  { value: "tr", label: "TR" },
];

const SECTIONS = ["features", "how", "security", "faq"] as const;

type Props = {
  /** A session cookie is present: offer the dashboard instead of the login. */
  loggedIn: boolean;
  contactHref: string;
};

export default function LandingHeader({ loggedIn, contactHref }: Props) {
  const t = useTranslations("landing.nav");
  const brand = useTranslations("landing")("brand");
  const { locale, switchLocale, isPending } = useLandingLocaleSwitch();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const dark = !solid && !open;
  const accountHref = loggedIn ? "/dashboard" : "/auth/login";
  const accountLabel = loggedIn ? t("dashboard") : t("login");

  return (
    <header
      className={`l-header fixed inset-x-0 top-0 z-50 ${dark ? "text-white" : "text-slate-900"}`}
      data-solid={!dark}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-900"
      >
        {t("skip")}
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 no-underline" aria-label={brand}>
          <LogoMark />
          <span className="text-[0.95rem] font-semibold tracking-tight sm:text-base">
            {brand}
          </span>
        </Link>

        <nav aria-label={t("menu")} className="hidden items-center gap-7 text-sm font-medium lg:flex">
          {SECTIONS.map((id) => (
            <a key={id} href={`#${id}`} className="l-navlink opacity-90 hover:opacity-100">
              {t(id)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSelect
            id="landing-language-select"
            label={t("language")}
            locale={locale}
            disabled={isPending}
            dark={dark}
            onChange={switchLocale}
          />
          <Link
            href={accountHref}
            className="hidden rounded-full px-3 py-2 text-sm font-semibold no-underline opacity-90 hover:opacity-100 sm:inline-flex"
          >
            {accountLabel}
          </Link>
          <a href={contactHref} className="l-btn l-btn-primary hidden !min-h-10 !px-4 !py-2 text-sm md:inline-flex">
            {t("cta")}
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full lg:hidden"
            aria-expanded={open}
            aria-controls="landing-mobile-menu"
            aria-label={open ? t("close") : t("menu")}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="landing-mobile-menu"
          className="border-t border-slate-200 bg-white px-5 pb-6 pt-2 text-slate-900 shadow-xl lg:hidden"
        >
          <nav aria-label={t("menu")} className="flex flex-col">
            {SECTIONS.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                className="border-b border-slate-100 py-3.5 text-base font-medium no-underline"
                onClick={() => setOpen(false)}
              >
                {t(id)}
              </a>
            ))}
          </nav>
          <div className="mt-5 flex flex-col gap-3">
            <a href={contactHref} className="l-btn l-btn-primary w-full">
              {t("cta")} <ArrowRight size={18} className="l-arrow" aria-hidden />
            </a>
            <Link href={accountHref} className="l-btn l-btn-ghost w-full">
              {accountLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function LanguageSelect({
  id,
  label,
  locale,
  disabled,
  dark,
  onChange,
}: {
  id: string;
  label: string;
  locale: Locale;
  disabled: boolean;
  dark: boolean;
  onChange: (locale: Locale) => void;
}) {
  return (
    <>
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={`cursor-pointer rounded-full border px-2.5 py-1.5 text-sm font-semibold ${
          dark
            ? "border-white/25 bg-white/10 text-white [&>option]:text-slate-900"
            : "border-slate-200 bg-white text-slate-800"
        }`}
        value={locale}
        disabled={disabled}
        aria-busy={disabled}
        onChange={(event) => {
          if (isLocale(event.target.value)) onChange(event.target.value);
        }}
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );
}

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <defs>
        <linearGradient id="l-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-primary-light)" />
          <stop offset="1" stopColor="var(--color-brand-300)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#l-logo-g)" />
      <path
        d="M9 20.5 14 11l4 7 2.5-4L24 20.5"
        fill="none"
        stroke="var(--color-night)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
