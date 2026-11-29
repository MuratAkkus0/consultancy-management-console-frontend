"use client";

import { useTranslations } from "@/i18n/client";
import * as Icons from "lucide-react";
import type { LucideProps } from "lucide-react";

interface PageBannerProps {
  namespace: string;
  badgeKey: string;
  titleKey: string;
  subtitleKey: string;
  iconName?: string;
  image: string;
}

export function PageBanner({
  namespace,
  badgeKey,
  titleKey,
  subtitleKey,
  iconName = "Sparkles",
  image,
}: PageBannerProps) {
  const t = useTranslations(namespace);
  const IconComponent =
    (Icons as unknown as Record<string, React.ComponentType<LucideProps>>)[iconName] || Icons.Sparkles;

  return (
    <section className="page-banner">
      <div className="page-banner__bg" style={{ backgroundImage: `url(${image})` }} />
      <div className="page-banner__overlay" />
      <div className="container page-banner__container">
        <div className="page-banner__content">
          <div className="page-banner__badge">
            <IconComponent className="w-4 h-4" />
            <span>{t(badgeKey)}</span>
          </div>
          <h1 className="page-banner__title">{t(titleKey)}</h1>
          <p className="page-banner__subtitle">{t(subtitleKey)}</p>
        </div>
      </div>
    </section>
  );
}
