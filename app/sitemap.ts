import type { MetadataRoute } from "next";
import { fetchBlogSitemap } from "@/lib/site-content/public";
import { buildSitemap } from "@/lib/site-content/sitemap";
import { isLandingEnabled, landingSitemapEntries } from "@/lib/landing";
import { MARKETING_LANDING_FLAG, PUBLIC_SITE_URL } from "@/lib/site-config";

// Marketing landing page (when enabled), public content pages, published blog
// posts (backend sitemap endpoint) and the legal pages. Regenerated at most
// once a minute.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const blog = await fetchBlogSitemap();
  return [
    ...landingSitemapEntries(isLandingEnabled(MARKETING_LANDING_FLAG), PUBLIC_SITE_URL),
    ...buildSitemap(blog.ok ? blog.data.data : []),
  ];
}
