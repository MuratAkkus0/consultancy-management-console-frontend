import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "@/i18n/server";
import { SUPPORTED_LOCALES } from "@/i18n/config";
import {
  CONTACT_EMAIL,
  DEMO_MAIL_SUBJECT,
  MARKETING_LANDING_FLAG,
  PUBLIC_SITE_URL,
} from "@/lib/site-config";
import {
  buildContactHref,
  buildLandingJsonLd,
  hasSessionCookie,
  isLandingEnabled,
  landingAlternates,
  landingUrl,
  ogImagePath,
  serializeJsonLd,
} from "@/lib/landing";
import LandingHeader from "@/components/landing/LandingHeader";
import Hero from "@/components/landing/Hero";
import Problem from "@/components/landing/Problem";
import RoleSwitcher from "@/components/landing/RoleSwitcher";
import Features from "@/components/landing/Features";
import JourneyFlow from "@/components/landing/JourneyFlow";
import Security from "@/components/landing/Security";
import Value from "@/components/landing/Value";
import Brand from "@/components/landing/Brand";
import Faq from "@/components/landing/Faq";
import Closing from "@/components/landing/Closing";
import LandingFooter from "@/components/landing/LandingFooter";

const OG_LOCALE: Record<(typeof SUPPORTED_LOCALES)[number], string> = {
  tr: "tr_TR",
  en: "en_US",
  de: "de_DE",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing");
  const locale = await getLocale();
  const url = landingUrl(PUBLIC_SITE_URL, locale);
  const image = {
    url: ogImagePath(locale),
    width: 1200,
    height: 630,
    alt: t("meta.ogTitle"),
  };

  return {
    title: { absolute: t("meta.title") },
    description: t("meta.description"),
    alternates: { canonical: url, languages: landingAlternates(PUBLIC_SITE_URL) },
    openGraph: {
      type: "website",
      url,
      siteName: t("brand"),
      title: t("meta.ogTitle"),
      description: t("meta.ogDescription"),
      locale: OG_LOCALE[locale],
      alternateLocale: SUPPORTED_LOCALES.filter((l) => l !== locale).map(
        (l) => OG_LOCALE[l],
      ),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: t("meta.ogTitle"),
      description: t("meta.ogDescription"),
      images: [image],
    },
  };
}

export default async function LandingPage() {
  if (!isLandingEnabled(MARKETING_LANDING_FLAG)) {
    // Same behaviour as before the landing page existed: the dashboard guard
    // sends visitors to the login page or to their role's home.
    redirect("/dashboard");
  }

  const t = await getTranslations("landing");
  const locale = await getLocale();
  const cookieStore = await cookies();
  const loggedIn = hasSessionCookie(cookieStore.getAll().map((c) => c.name));
  const contactHref = buildContactHref(CONTACT_EMAIL, DEMO_MAIL_SUBJECT);

  const jsonLd = buildLandingJsonLd({
    siteUrl: PUBLIC_SITE_URL,
    locale,
    name: t("productName"),
    description: t("meta.description"),
  });

  return (
    <div className="landing flex min-h-full flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <LandingHeader loggedIn={loggedIn} contactHref={contactHref} />
      <main id="main" className="flex-1">
        <Hero contactHref={contactHref} />
        <Problem />
        <RoleSwitcher />
        <Features />
        <JourneyFlow />
        <Security />
        <Value />
        <Brand />
        <Faq />
        <Closing contactHref={contactHref} />
      </main>
      <LandingFooter />
    </div>
  );
}
