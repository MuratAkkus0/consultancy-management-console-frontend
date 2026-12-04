import type { MetadataRoute } from "next";
import { PUBLIC_SITE_URL } from "@/lib/site-config";
import { CONTENT_LOCALES, PAGE_PATHS, type ContentLocale, type PublicPageKey } from "./constants";
import type { FetchResult } from "./public";
import type { SitemapEntry } from "./types";

// `/` (the landing page) is listed by app/sitemap.ts; `/home` redirects to it
// and is never listed (AKK-369).
export const CONTENT_PAGE_KEYS = [
  "services",
  "pricing",
  "about",
  "contact",
  "success-stories",
  "blog-page",
] as const satisfies readonly PublicPageKey[];
export type ContentPageKey = (typeof CONTENT_PAGE_KEYS)[number];

/** Every content path in sitemap order; only the renderable ones are listed. */
export const CONTENT_PATHS = CONTENT_PAGE_KEYS.map((key) => PAGE_PATHS[key]).filter(
  (path): path is string => Boolean(path),
);

// Always listed: LegalContentPage falls back to the bundled locale text for
// every legal page (agb included), so these never 404 (AKK-427, AKK-440).
export const LEGAL_PATHS = ["/impressum", "/datenschutz", "/agb"] as const;

type PageFetcher = (pageKey: ContentPageKey, locale: ContentLocale) => Promise<FetchResult<unknown>>;

/**
 * Paths of the content pages that render (AKK-450). ContentPage and
 * contentPageMetadata 404 on `not-found` and show a noindex "unavailable"
 * message on `unavailable`, so a page is listed only when it is published in
 * at least one content locale. All checks run in parallel.
 */
export async function renderableContentPaths(fetchPage: PageFetcher): Promise<string[]> {
  const published = await Promise.all(
    CONTENT_PAGE_KEYS.map(async (pageKey) => {
      const results = await Promise.all(
        CONTENT_LOCALES.map((locale) => fetchPage(pageKey, locale).catch(() => null)),
      );
      return results.some((result) => result?.ok === true);
    }),
  );
  return CONTENT_PAGE_KEYS.flatMap((pageKey, index) => {
    const path = PAGE_PATHS[pageKey];
    return published[index] && path ? [path] : [];
  });
}

/**
 * The locale is a cookie, not part of the URL, so a slug published in several
 * locales is one URL; it is listed once with its latest update.
 */
export function blogSitemapEntries(entries: SitemapEntry[]): MetadataRoute.Sitemap {
  const latest = new Map<string, Date>();
  for (const entry of entries) {
    const updated = new Date(entry.updatedAt);
    if (Number.isNaN(updated.getTime())) continue;
    const previous = latest.get(entry.slug);
    if (!previous || updated > previous) latest.set(entry.slug, updated);
  }
  return [...latest].map(([slug, lastModified]) => ({
    url: `${PUBLIC_SITE_URL}/blog/${encodeURIComponent(slug)}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.6,
  }));
}

/**
 * `contentPaths` are the content pages that render (see
 * {@link renderableContentPaths}); none are listed by default.
 */
export function buildSitemap(
  blog: SitemapEntry[],
  { contentPaths = [], now = new Date() }: { contentPaths?: readonly string[]; now?: Date } = {},
): MetadataRoute.Sitemap {
  return [
    ...contentPaths.map((path) => ({
      url: `${PUBLIC_SITE_URL}${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...blogSitemapEntries(blog),
    ...LEGAL_PATHS.map((path) => ({
      url: `${PUBLIC_SITE_URL}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ];
}
