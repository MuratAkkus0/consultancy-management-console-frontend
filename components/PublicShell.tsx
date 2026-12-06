import PublicFooter from "@/components/PublicFooter";
import PublicHeader from "@/components/PublicHeader";
import { LocaleSectionsProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/loader";
import { getLocale } from "@/i18n/server";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { navLinksFrom } from "@/components/site-content/views/SiteChrome";
import { fetchPublicPage } from "@/lib/site-content/public";

/**
 * Header + footer around the public pages. Shared by the `(public)` group
 * (auth, onboarding, legal; has a route-level loading UI) and the `(content)`
 * group (CMS pages + blog; no loading UI so notFound() yields a real 404).
 */
export default async function PublicShell({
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
  // Navigation and footer from site content (cached 60 s); without them the
  // shell keeps its minimal brand + legal links.
  const [header, footer] = await Promise.all([
    fetchPublicPage("header", locale),
    fetchPublicPage("footer", locale),
  ]);

  return (
    <LocaleSectionsProvider
      sections={sections}
      fallbackSections={fallbackSections}
    >
      <PublicHeader navLinks={header.ok ? navLinksFrom(header.data.content) : []} />
      <main className="flex-1">{children}</main>
      <PublicFooter content={footer.ok ? footer.data.content : null} />
    </LocaleSectionsProvider>
  );
}
