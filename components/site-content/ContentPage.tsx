import { notFound } from "next/navigation";
import { getTranslations } from "@/i18n/server";
import type { PageKey } from "@/lib/site-content/constants";
import { loadPublicPage } from "@/lib/site-content/server";
import PageView from "./views/PageView";
import { ContentUnavailable } from "./views/common";

/**
 * Server component for a public page backed by site content: a draft or
 * missing page is a 404, an unreachable backend shows a friendly message.
 */
export default async function ContentPage({ pageKey }: { pageKey: PageKey }) {
  const { locale, result } = await loadPublicPage(pageKey);
  if (!result.ok) {
    if (result.reason === "not-found") notFound();
    const t = await getTranslations("errors.contentUnavailable");
    return <ContentUnavailable title={t("title")} description={t("description")} />;
  }
  return <PageView pageKey={pageKey} content={result.data.content} locale={locale} />;
}
