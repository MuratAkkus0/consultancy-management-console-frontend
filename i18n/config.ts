export const SUPPORTED_LOCALES = ["tr", "en", "de"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export function parseDefaultLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : "tr";
}

/**
 * Installation default: first-time visitors without a cookie or a matching
 * Accept-Language, and the dictionary that back-fills missing keys. Set with
 * NEXT_PUBLIC_DEFAULT_LOCALE at build time; Turkish when unset or invalid.
 */
export const DEFAULT_LOCALE: Locale = parseDefaultLocale(
  process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
);

export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  );
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
