import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import type { LegalPageKey } from "@/lib/site-content/constants";
import { loadPublicPage, seoFrom, seoMetadata } from "@/lib/site-content/server";
import { list, str } from "@/lib/site-content/read";
import type { JsonValue, PageContent } from "@/lib/site-content/types";
import LegalView from "./views/LegalView";

// impressum / datenschutz / agb. The text an admin publishes in the panel
// wins; while it is missing, unpublished or the backend is unreachable, the
// bundled locale text is shown so a legally required page never disappears.

async function bundledContent(pageKey: LegalPageKey): Promise<PageContent> {
  const t = await getTranslations(pageKey);
  return {
    header: (t.raw<JsonValue>("header") ?? {}) as JsonValue,
    sections: (t.raw<JsonValue>("sections") ?? []) as JsonValue,
  };
}

export async function legalPageMetadata(pageKey: LegalPageKey): Promise<Metadata> {
  const { result } = await loadPublicPage(pageKey);
  const fromContent = result.ok ? seoFrom(result.data.content) : { title: "", description: "" };
  const t = await getTranslations(`metadata.${pageKey}`);
  return seoMetadata(
    {
      title: fromContent.title || (result.ok ? str(result.data.content, "header.title") : "") || t("title"),
      description: fromContent.description || t("description"),
    },
    `/${pageKey}`,
  );
}

/** A published page without any section would render an empty legal page. */
export function hasSections(content: PageContent | null | undefined): boolean {
  return list(content ?? undefined, "sections").length > 0;
}

export default async function LegalContentPage({ pageKey }: { pageKey: LegalPageKey }) {
  const { result } = await loadPublicPage(pageKey);
  const content =
    result.ok && hasSections(result.data.content) ? result.data.content : await bundledContent(pageKey);
  return <LegalView content={content} />;
}
