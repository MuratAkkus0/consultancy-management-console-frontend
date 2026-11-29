import { getDictionary } from "./loader";
import { getLocale } from "./server";
import { DEFAULT_LOCALE } from "./config";
import { LocaleSectionsProvider } from "./client";

/**
 * Server-side helper for page-level dictionary scoping: fetches exactly the
 * declared dictionary sections for the active locale (plus the default-locale copy
 * for fallback) and exposes them to every client component below via
 * {@link LocaleSectionsProvider}.
 *
 * Usage — wrap a page's content:
 *
 *   <ProvideSections sections={["home"]}>…</ProvideSections>
 */
export async function ProvideSections({
  sections,
  children,
}: {
  sections: readonly string[];
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale, sections);
  const fallbackSections =
    locale === DEFAULT_LOCALE
      ? null
      : await getDictionary(DEFAULT_LOCALE, sections);

  return (
    <LocaleSectionsProvider
      sections={dictionary}
      fallbackSections={fallbackSections}
    >
      {children}
    </LocaleSectionsProvider>
  );
}