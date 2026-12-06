import type { MetadataRoute } from "next";
import { fetchBlogSitemap, fetchPublicPage } from "@/lib/site-content/public";
import { buildSitemap, renderableContentPaths } from "@/lib/site-content/sitemap";
import { isLandingEnabled, landingSitemapEntries } from "@/lib/landing";
import { MARKETING_LANDING_FLAG, PUBLIC_SITE_URL } from "@/lib/site-config";

// Marketing landing page (when enabled), the public content pages that render
// (published in at least one locale, AKK-450), published blog
// posts (backend sitemap endpoint) and the legal pages. Regenerated at most
// once a minute.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blog, contentPaths] = await Promise.all([
    fetchBlogSitemap(),
    renderableContentPaths(fetchPublicPage),
  ]);
  return [
    ...landingSitemapEntries(isLandingEnabled(MARKETING_LANDING_FLAG), PUBLIC_SITE_URL),
    ...buildSitemap(blog.ok ? blog.data.data : [], { contentPaths }),
  ];
}
