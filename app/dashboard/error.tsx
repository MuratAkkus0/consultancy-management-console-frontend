"use client";

import { useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { RefreshCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors.runtime");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h2 className="text-2xl font-bold text-gray-800">{t("title")}</h2>
      <p className="text-gray-500">{t("description")}</p>
      <button
        onClick={() => reset()}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white font-semibold rounded-xl hover:bg-orange-600 transition-all"
      >
        <RefreshCw className="w-4 h-4" />
        {t("retry")}
      </button>
    </div>
  );
}
