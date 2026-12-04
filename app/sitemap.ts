import type { MetadataRoute } from "next";
import { fetchBlogSitemap } from "@/lib/site-content/public";
import { buildSitemap } from "@/lib/site-content/sitemap";

// Public content pages, published blog posts (backend sitemap endpoint) and
// the legal pages. Regenerated at most once a minute.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const blog = await fetchBlogSitemap();
  return buildSitemap(blog.ok ? blog.data.data : []);
}
