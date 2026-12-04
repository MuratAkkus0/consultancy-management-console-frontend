import { SITE_URL } from "@/lib/site-config";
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
        url: `${SITE_URL}/blog/visa`,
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
      `${SITE_URL}/services`,
      `${SITE_URL}/pricing`,
      `${SITE_URL}/about`,
      `${SITE_URL}/contact`,
      `${SITE_URL}/success-stories`,
      `${SITE_URL}/blog`,
      `${SITE_URL}/blog/post`,
      `${SITE_URL}/impressum`,
      `${SITE_URL}/datenschutz`,
      `${SITE_URL}/agb`,
    ]);
  });

  it("never lists /home, the retired CMS home page (AKK-369)", () => {
    const urls = buildSitemap([], new Date()).map((e) => e.url);
    expect(urls).not.toContain(`${SITE_URL}/home`);
    expect(urls.some((url) => new URL(url).pathname.startsWith("/home"))).toBe(false);
  });
});
