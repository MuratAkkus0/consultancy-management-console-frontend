"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslations } from "@/i18n/client";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function RuntimeError({ error, reset }: ErrorProps) {
  const t = useTranslations("errors.runtime");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="container" role="alert" aria-live="assertive">
      <div className="mx-auto max-w-2xl py-24 text-center">
        <h1 className="mb-4 text-3xl font-extrabold text-ink">{t("title")}</h1>
        <p className="mb-8 text-muted">{t("description")}</p>
        <button
          type="button"
          className="btn btn--primary btn--large"
          onClick={() => reset()}
        >
          <RefreshCw size={20} aria-hidden="true" />
          {t("retry")}
        </button>
      </div>
    </section>
  );
}
