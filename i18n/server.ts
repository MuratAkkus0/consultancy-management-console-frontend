import "server-only";
import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  resolveLocale,
  type Locale,
} from "./config";
import { pickLocaleFromAcceptLanguage } from "./negotiate";
import { getDictionary } from "./loader";
import { createTranslator, type Translator } from "./translator";

export async function getLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(LOCALE_COOKIE)?.value;
    if (cookieValue) return resolveLocale(cookieValue);

    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    return pickLocaleFromAcceptLanguage(acceptLanguage);
  } catch {
    return DEFAULT_LOCALE;
  }
}

/**
 * Resolves the top-level dictionary key a namespace belongs to — every
 * namespace is a path inside one dictionary section ("metadata.about" → "metadata").
 */
function sectionFor(namespace: string | undefined): string | undefined {
  if (!namespace) return undefined;
  return namespace.split(".")[0] || undefined;
}

export async function getTranslations(namespace?: string): Promise<Translator> {
  const locale = await getLocale();
  const section = sectionFor(namespace);
  const dictionary = section
    ? await getDictionary(locale, [section])
    : await getDictionary(locale);
  const fallback =
    locale === DEFAULT_LOCALE
      ? null
      : section
        ? await getDictionary(DEFAULT_LOCALE, [section])
        : await getDictionary(DEFAULT_LOCALE);
  return createTranslator(dictionary, namespace, { fallback });
}
