import type { MetadataRoute } from "next";
import { PUBLIC_SITE_URL } from "@/lib/site-config";
import { PAGE_PATHS } from "./constants";
import type { SitemapEntry } from "./types";

// `/` (the landing page) is listed by app/sitemap.ts; `/home` redirects to it
// and is never listed (AKK-369).
export const CONTENT_PATHS = [
  PAGE_PATHS.services,
  PAGE_PATHS.pricing,
  PAGE_PATHS.about,
  PAGE_PATHS.contact,
  PAGE_PATHS["success-stories"],
  PAGE_PATHS["blog-page"],
].filter((path): path is string => Boolean(path));

export const LEGAL_PATHS = ["/impressum", "/datenschutz", "/agb"] as const;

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

export function buildSitemap(blog: SitemapEntry[], now = new Date()): MetadataRoute.Sitemap {
  return [
    ...CONTENT_PATHS.map((path) => ({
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
