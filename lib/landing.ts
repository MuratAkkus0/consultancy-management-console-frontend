/**
 * Small, framework-free helpers behind the marketing landing page at `/`.
 * Kept out of the components so they can be unit tested in isolation.
 */
import type { MetadataRoute } from "next";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import { MARKETING_DEFAULT_LOCALE, MARKETING_LANG_PARAM } from "@/i18n/marketing-locale";

/**
 * Cookie names better-auth uses for the session token. The `__Secure-` prefix
 * is added when the auth server runs behind HTTPS (production).
 */
export const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
] as const;

/**
 * True when the request carries a better-auth session cookie. This is only a
 * hint for the landing header ("Open dashboard" instead of "Log in"): the
 * dashboard guard still validates the session itself, so a stale cookie just
 * leads to the login page as before.
 */
export function hasSessionCookie(
  cookieNames: Iterable<string>,
): boolean {
  for (const name of cookieNames) {
    if ((SESSION_COOKIE_NAMES as readonly string[]).includes(name)) {
      return true;
    }
  }
  return false;
}

/**
 * Where the "request a demo" call to action points. Uses the organisation's
 * contact e-mail from the environment when present; otherwise falls back to
 * the legal notice page, which lists the contact details.
 */
export function buildContactHref(
  email: string | undefined,
  subject: string,
): string {
  const address = email?.trim();
  if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return "/impressum";
  }
  return `mailto:${address}?subject=${encodeURIComponent(subject)}`;
}

/**
 * The landing page is on by default. Installations that run this frontend for
 * a single consultancy (no marketing site) can set
 * `NEXT_PUBLIC_MARKETING_LANDING=false` to keep the old `/` → `/dashboard`
 * behaviour.
 */
export function isLandingEnabled(flag: string | undefined): boolean {
  return flag?.trim().toLowerCase() !== "false";
}

/** Cubic ease-out: fast start, gentle stop. `t` is clamped to [0, 1]. */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Value shown by an animated counter after `elapsed` ms of a `duration` ms
 * run towards `target`. Always an integer and never overshoots.
 */
export function countAt(
  target: number,
  elapsed: number,
  duration: number,
): number {
  if (duration <= 0) return target;
  return Math.round(target * easeOutCubic(elapsed / duration));
}

/**
 * Scroll progress (0..1) of an element through the viewport, in the spirit of
 * scroll-timeline offsets: 0 when the element's top reaches `start` × viewport
 * height, 1 when its bottom reaches `end` × viewport height.
 *
 * Example: start = 0, end = 1 → 0 when the top hits the top of the viewport,
 * 1 when the bottom hits the bottom (a pinned, taller-than-viewport section).
 */
export function scrollProgress(
  top: number,
  height: number,
  viewportHeight: number,
  start: number,
  end: number,
): number {
  const distance = height + viewportHeight * (start - end);
  if (distance <= 0) return top <= viewportHeight * start ? 1 : 0;
  const progress = (viewportHeight * start - top) / distance;
  return Math.min(1, Math.max(0, progress));
}

/**
 * Index of the last journey step whose threshold the scroll progress (0..1)
 * has passed, or -1 before the first one. Steps are spread evenly.
 */
export function activeStepIndex(progress: number, stepCount: number): number {
  if (stepCount <= 0) return -1;
  if (!(progress > 0)) return -1;
  return Math.min(stepCount - 1, Math.floor(progress * stepCount));
}

/**
 * URL of the landing page in one language. The German page (the marketing
 * default) is the bare domain; the others add `?lang=`, which the proxy turns
 * into the locale cookie. Used for the canonical link and hreflang.
 */
export function landingUrl(siteUrl: string, locale: Locale): string {
  return `${siteUrl.replace(/\/$/, "")}${landingPath(locale)}`;
}

/**
 * Site-relative path of the landing page in one language: `/` for German,
 * `/?lang=xx` otherwise. The language switcher navigates here, so a visitor on
 * `/?lang=en` who picks TR does not keep an outdated `?lang=en` in the URL.
 */
export function landingPath(locale: Locale): string {
  return locale === MARKETING_DEFAULT_LOCALE
    ? "/"
    : `/?${MARKETING_LANG_PARAM}=${locale}`;
}

/** hreflang map for the landing page, including `x-default` (German). */
export function landingAlternates(siteUrl: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = landingUrl(siteUrl, locale);
  }
  languages["x-default"] = landingUrl(siteUrl, MARKETING_DEFAULT_LOCALE);
  return languages;
}

/** Company behind the product, as given in the approved landing copy (AKK-332 §2, §6). */
export const PUBLISHER = {
  name: "Akkus Studio",
  streetAddress: "Helmsweg 30",
  postalCode: "21073",
  locality: "Hamburg",
  country: "DE",
} as const;

/**
 * Structured data for the landing page: the publishing organisation and the
 * software itself. Deliberately without `offers` (no approved pricing) and
 * without `aggregateRating` (no reviews to show).
 */
export function buildLandingJsonLd({
  siteUrl,
  locale,
  name,
  description,
}: {
  siteUrl: string;
  locale: Locale;
  name: string;
  description: string;
}) {
  const url = landingUrl(siteUrl, MARKETING_DEFAULT_LOCALE);
  const organizationId = `${url}#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: PUBLISHER.name,
        url,
        address: {
          "@type": "PostalAddress",
          streetAddress: PUBLISHER.streetAddress,
          postalCode: PUBLISHER.postalCode,
          addressLocality: PUBLISHER.locality,
          addressCountry: PUBLISHER.country,
        },
      },
      {
        "@type": "SoftwareApplication",
        name,
        description,
        url: landingUrl(siteUrl, locale),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Android, iOS",
        inLanguage: [...SUPPORTED_LOCALES],
        publisher: { "@id": organizationId },
      },
    ],
  };
}

/**
 * JSON for an inline `<script type="application/ld+json">`. Escapes `<` so a
 * translated string can never close the script element.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Path of the per-language social preview image (see `app/og/[file]/route.tsx`). */
export function ogImagePath(locale: Locale): string {
  return `/og/og-landing-${locale}.png`;
}

/** Lifetime of a personal download link in the product, in seconds (5 minutes). */
export const LINK_LIFETIME_SECONDS = 300;

/**
 * Seconds left on the demo download link after `elapsed` ms of a sped-up run
 * that lasts `runMs` ms in total. Counts down from 300 to 0 and stays at 0.
 */
export function linkSecondsLeft(elapsed: number, runMs: number): number {
  if (runMs <= 0) return 0;
  const progress = Math.min(1, Math.max(0, elapsed / runMs));
  return Math.ceil(LINK_LIFETIME_SECONDS * (1 - progress));
}

/** `m:ss` for a number of seconds, e.g. 300 → "5:00", 59 → "0:59". */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Sitemap entry for the landing page at `/`, with its hreflang alternates, or
 * nothing when the landing page is switched off. The content pages, blog and
 * legal pages come from `buildSitemap` in `lib/site-content/sitemap.ts`.
 */
export function landingSitemapEntries(
  enabled: boolean,
  siteUrl: string,
  now = new Date(),
): MetadataRoute.Sitemap {
  if (!enabled) return [];
  return [
    {
      url: landingUrl(siteUrl, MARKETING_DEFAULT_LOCALE),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
      alternates: { languages: landingAlternates(siteUrl) },
    },
  ];
}
