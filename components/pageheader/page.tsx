"use client";

import { useTranslations } from "@/i18n/client";
import * as Icons from "lucide-react";
import type { LucideProps } from "lucide-react";

interface PageHeaderProps {
  badgeKey: string;
  titleKey: string;
  subtitleKey: string;
  namespace?: string;
  iconName?: string;
}

export function PageHeader({ 
  badgeKey, 
  titleKey, 
  subtitleKey, 
  namespace = "common",
  iconName = "Sparkles"
}: PageHeaderProps) {
  const t = useTranslations(namespace);
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<LucideProps>>)[iconName] || Icons.Sparkles;
  
  return (
    <div className="text-center max-w-3xl mx-auto mb-12 md:mb-16 mt-28">
      <div className="inline-flex items-center gap-2 bg-[var(--color-primary-light)] text-[var(--color-primary)] px-4 py-2 rounded-full text-sm font-semibold mb-4">
        <IconComponent className="w-4 h-4" />
        <span>{t(badgeKey)}</span>
      </div>
      <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] bg-clip-text text-transparent mb-4">
        {t(titleKey)}
      </h1>
      <p className="text-gray-600 text-lg">
        {t(subtitleKey)}
      </p>
    </div>
  );
}