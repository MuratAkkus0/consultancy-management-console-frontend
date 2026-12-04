import { PUBLIC_SITE_URL } from "@/lib/site-config";
import { blogSitemapEntries, buildSitemap } from "./sitemap";

describe("sitemap", () => {
  it("lists each slug once with its latest update and skips bad dates", () => {
    const entries = blogSitemapEntries([
      { slug: "visa", locale: "tr", updatedAt: "2026-12-01T00:00:00.000Z" },
      { slug: "visa", locale: "en", updatedAt: "2026-12-03T00:00:00.000Z" },
      { slug: "visa", locale: "de", updatedAt: "2026-12-02T00:00:00.000Z" },
      { slug: "bad", locale: "tr", updatedAt: "not a date" },
    ]);
    expect(entries).toEqual([
      {
        url: `${PUBLIC_SITE_URL}/blog/visa`,
        lastModified: new Date("2026-12-03T00:00:00.000Z"),
        changeFrequency: "monthly",
        priority: 0.6,
      },
    ]);
  });

  it("includes the public pages, the blog posts and the legal pages", () => {
    const now = new Date("2026-12-04T00:00:00.000Z");
    const urls = buildSitemap([{ slug: "post", locale: "tr", updatedAt: now.toISOString() }], now).map((e) => e.url);
    expect(urls).toEqual([
      `${PUBLIC_SITE_URL}/services`,
      `${PUBLIC_SITE_URL}/pricing`,
      `${PUBLIC_SITE_URL}/about`,
      `${PUBLIC_SITE_URL}/contact`,
      `${PUBLIC_SITE_URL}/success-stories`,
      `${PUBLIC_SITE_URL}/blog`,
      `${PUBLIC_SITE_URL}/blog/post`,
      `${PUBLIC_SITE_URL}/impressum`,
      `${PUBLIC_SITE_URL}/datenschutz`,
      `${PUBLIC_SITE_URL}/agb`,
    ]);
  });

  it("never lists /home, the retired CMS home page (AKK-369)", () => {
    const urls = buildSitemap([], new Date()).map((e) => e.url);
    expect(urls).not.toContain(`${PUBLIC_SITE_URL}/home`);
    expect(urls.some((url) => new URL(url).pathname.startsWith("/home"))).toBe(false);
  });
});
