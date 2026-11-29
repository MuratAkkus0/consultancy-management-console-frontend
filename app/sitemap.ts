import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-config";

// Only the legal pages are public; everything else sits behind a login.
const STATIC_PATHS = ["/impressum", "/datenschutz", "/agb"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return STATIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.3,
  }));
}
