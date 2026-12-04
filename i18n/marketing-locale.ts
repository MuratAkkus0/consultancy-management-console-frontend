import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { pickLocaleFromAcceptLanguage } from "./negotiate";

/**
 * Language of the public marketing page for a first-time visitor whose
 * browser asks for none of the supported languages. The product itself keeps
 * {@link DEFAULT_LOCALE}; only the landing page at `/` falls back to German,
 * because its audience is German consultancies (AKK-329 decision).
 */
export const MARKETING_DEFAULT_LOCALE: Locale = "de";

/** Query parameter that selects the language of the marketing page (hreflang URLs). */
export const MARKETING_LANG_PARAM = "lang";

export function isMarketingPath(pathname: string): boolean {
  return pathname === "/";
}

/**
 * Public pages whose first-visit fallback is {@link MARKETING_DEFAULT_LOCALE}:
 * the landing page and the German-market legal pages (AKK-439 item 2), so a
 * visitor or crawler without cookie or matching `Accept-Language` gets the
 * same language on `/`, `/impressum` and `/datenschutz`.
 */
export const GERMAN_FALLBACK_PATHS: readonly string[] = ["/", "/impressum", "/datenschutz"];

export function usesMarketingDefault(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return GERMAN_FALLBACK_PATHS.includes(path);
}

export type ProxyLocaleInput = {
  pathname: string;
  /** Current value of the locale cookie, if the visitor has one. */
  cookieLocale: string | undefined;
  /** Value of `?lang=` on the request URL, if any. */
  langParam: string | null;
  acceptLanguage: string | null;
};

/**
 * Which locale the proxy should store in the locale cookie for this request,
 * or `null` to leave the cookie alone.
 *
 * 1. `/?lang=xx` (the per-language URLs announced through hreflang) is an
 *    explicit choice and is stored.
 * 2. Otherwise an existing cookie always wins, so returning users keep their
 *    language whatever the defaults are.
 * 3. A first visit is negotiated from `Accept-Language`; without a match the
 *    marketing page and the legal pages (see {@link usesMarketingDefault})
 *    fall back to German and every other route to {@link DEFAULT_LOCALE}.
 */
export function decideProxyLocale({
  pathname,
  cookieLocale,
  langParam,
  acceptLanguage,
}: ProxyLocaleInput): Locale | null {
  const marketing = isMarketingPath(pathname);

  if (marketing && isLocale(langParam)) {
    return langParam === cookieLocale ? null : langParam;
  }
  if (cookieLocale) return null;

  return pickLocaleFromAcceptLanguage(
    acceptLanguage,
    usesMarketingDefault(pathname) ? MARKETING_DEFAULT_LOCALE : DEFAULT_LOCALE,
  );
}
