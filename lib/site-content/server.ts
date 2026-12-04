import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { PUBLIC_SITE_URL } from "@/lib/site-config";
import type { PageKey } from "./constants";
import { fetchPublicPage, type FetchResult } from "./public";
import { str } from "./read";
import type { PageContent, PublicPage } from "./types";

export async function loadPublicPage(
  pageKey: PageKey,
): Promise<{ locale: Awaited<ReturnType<typeof getLocale>>; result: FetchResult<PublicPage> }> {
  const locale = await getLocale();
  return { locale, result: await fetchPublicPage(pageKey, locale) };
}

/** Builds page metadata from `content.seo` (falls back to global-seo). */
export function seoMetadata(
  seo: { title: string; description: string },
  path: string,
): Metadata {
  const url = `${PUBLIC_SITE_URL}${path}`;
  return {
    ...(seo.title ? { title: seo.title } : {}),
    ...(seo.description ? { description: seo.description } : {}),
    alternates: { canonical: url },
    openGraph: {
      ...(seo.title ? { title: seo.title } : {}),
      ...(seo.description ? { description: seo.description } : {}),
      url,
      type: "website",
    },
  };
}

/** `{ title, description }` under `path` ("" = top level, as in global-seo). */
export function seoFrom(content: PageContent | null | undefined, path = "seo") {
  const prefix = path ? `${path}.` : "";
  return {
    title: str(content ?? undefined, `${prefix}title`),
    description: str(content ?? undefined, `${prefix}description`),
  };
}

/** Keeps a "content unavailable" response (backend down) out of search indexes. */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

export async function contentPageMetadata(
  pageKey: PageKey,
  path: string,
  { missingIsNotFound = true }: { missingIsNotFound?: boolean } = {},
): Promise<Metadata> {
  const { locale, result } = await loadPublicPage(pageKey);
  // A missing/draft page is a 404. The status is only a real 404 because the
  // (content) route group has no loading.tsx (nothing streams before this).
  // Pages that render without their content (the blog list) opt out.
  if (missingIsNotFound && !result.ok && result.reason === "not-found") notFound();
  let seo = result.ok ? seoFrom(result.data.content) : { title: "", description: "" };
  if (!seo.title || !seo.description) {
    const global = await fetchPublicPage("global-seo", locale);
    const fallback = global.ok ? seoFrom(global.data.content, "") : { title: "", description: "" };
    seo = { title: seo.title || fallback.title, description: seo.description || fallback.description };
  }
  const meta = seoMetadata(seo, path);
  return !result.ok && result.reason === "unavailable" ? { ...meta, robots: NOINDEX } : meta;
}
