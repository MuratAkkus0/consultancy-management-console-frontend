import Link from "next/link";
import { Home } from "lucide-react";
import { getTranslations } from "@/i18n/server";

export default async function NotFound() {
  const t = await getTranslations("errors.notFound");

  return (
    <section className="container">
      <div className="mx-auto max-w-2xl py-24 text-center">
        <p className="mb-2 text-6xl font-extrabold text-primary">404</p>
        <h1 className="mb-4 text-3xl font-extrabold text-ink">{t("title")}</h1>
        <p className="mb-8 text-muted">{t("description")}</p>
        <Link href="/" className="btn btn--primary btn--large">
          <Home size={20} aria-hidden="true" />
          {t("homeLink")}
        </Link>
      </div>
    </section>
  );
}
