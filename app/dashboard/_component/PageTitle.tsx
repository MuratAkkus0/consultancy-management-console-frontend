'use client';

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import type { PageKey } from "@/lib/pageHelp";

interface PageTitleProps {
  title?: string;
  description?: string;
  namespace?: string;
  titleKey?: string;
  descriptionKey?: string;
  titleFallback?: string;
  descriptionFallback?: string;
  helpKey?: PageKey;
  backHref?: string;
  action?: ReactNode;
}

export default function PageTitle({
  title: titleOverride,
  namespace = "dashboard",
  titleKey = "title",
  titleFallback,
  helpKey,
  backHref,
  action,
}: PageTitleProps) {
  const t = useTranslations(namespace);

  const isMissing = (value: string, key: string) =>
    value === key || value === `${namespace}.${key}`;

  const translatedTitle = t(titleKey);

  const title =
    titleOverride ??
    (isMissing(translatedTitle, titleKey) && titleFallback
      ? titleFallback
      : translatedTitle);

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        {backHref && (
          <Link
            href={backHref}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5 text-gray-500" />
          </Link>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 break-words">{title}</h1>
            {helpKey && <PageHelp pageKey={helpKey} />}
          </div>
        </div>
      </div>
      {action}
    </div>
  );
}
