'use client';

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "@/i18n/client";

export default function ErrorBanner({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("dashboard");
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-panel border border-[#fecaca] bg-danger-bg p-4 text-danger-fg">
      <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{t("states.loadError")}</p>
        <p className="text-[13px]">{t("states.loadErrorText")}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-control border border-line-strong bg-white px-4 text-sm font-medium text-ink hover:bg-canvas-app"
      >
        {t("states.retry")}
      </button>
    </div>
  );
}
