import PublicFooter from "@/components/PublicFooter";
import PublicHeader from "@/components/PublicHeader";
import { LocaleSectionsProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/loader";
import { getLocale } from "@/i18n/server";
import { DEFAULT_LOCALE } from "@/i18n/config";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const PUBLIC_SHELL_SECTIONS = ["footer"] as const;
  const sections = await getDictionary(locale, PUBLIC_SHELL_SECTIONS);
  const fallbackSections =
    locale === DEFAULT_LOCALE
      ? null
      : await getDictionary(DEFAULT_LOCALE, PUBLIC_SHELL_SECTIONS);

  return (
    <LocaleSectionsProvider
      sections={sections}
      fallbackSections={fallbackSections}
    >
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </LocaleSectionsProvider>
  );
}
