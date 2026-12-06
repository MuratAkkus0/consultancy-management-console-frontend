import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/loader";
import { getLocale, getTranslations } from "@/i18n/server";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/i18n/config";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import { SITE_NAME, PUBLIC_SITE_URL } from "@/lib/site-config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const OG_LOCALE_MAP: Record<(typeof SUPPORTED_LOCALES)[number], string> = {
  tr: "tr_TR",
  en: "en_US",
  de: "de_DE",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  const locale = await getLocale();

  return {
    metadataBase: new URL(PUBLIC_SITE_URL),
    applicationName: SITE_NAME,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "default",
    },
    icons: {
      apple: "/icons/icon-192.png",
    },
    title: {
      default: t("title"),
      template: `%s | ${t("title")}`,
    },
    description: t("description"),
    openGraph: {
      title: t("title"),
      description: t("description"),
      siteName: t("title"),
      locale: OG_LOCALE_MAP[locale],
      alternateLocale: SUPPORTED_LOCALES.filter((l) => l !== locale).map(
        (l) => OG_LOCALE_MAP[l],
      ),
      type: "website",
      url: PUBLIC_SITE_URL,
    },
    twitter: {
      card: "summary",
      title: t("title"),
      description: t("description"),
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  // Global chrome only — pages and route-group layouts add their own sections
  // via <ProvideSections>/<LocaleSectionsProvider>.
  const SHELL_SECTIONS = ["metadata", "errors", "general"] as const;
  const dictionary = await getDictionary(locale, SHELL_SECTIONS);
  const fallbackDictionary =
    locale === DEFAULT_LOCALE
      ? null
      : await getDictionary(DEFAULT_LOCALE, SHELL_SECTIONS);

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: PUBLIC_SITE_URL,
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: PUBLIC_SITE_URL,
    inLanguage: locale,
  };

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegistration />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <LocaleProvider
          locale={locale}
          dictionary={dictionary}
          fallbackDictionary={fallbackDictionary}
        >
          {children}
          <PwaInstallPrompt />
        </LocaleProvider>
      </body>
    </html>
  );
}
