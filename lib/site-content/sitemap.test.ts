import { PUBLIC_SITE_URL } from "@/lib/site-config";
import type { ContentLocale } from "./constants";
import type { FetchResult } from "./public";
import {
  CONTENT_PATHS,
  blogSitemapEntries,
  buildSitemap,
  renderableContentPaths,
  type ContentPageKey,
} from "./sitemap";

const PUBLISHED: FetchResult<unknown> = { ok: true, data: {} };
const NOT_FOUND: FetchResult<unknown> = { ok: false, reason: "not-found" };
const UNAVAILABLE: FetchResult<unknown> = { ok: false, reason: "unavailable" };

/** Fetcher answering from `pages[pageKey][locale]`; anything unset is not-found (draft/missing). */
function fetcher(pages: Partial<Record<ContentPageKey, Partial<Record<ContentLocale, FetchResult<unknown>>>>>) {
  return jest.fn(async (pageKey: ContentPageKey, locale: ContentLocale) => pages[pageKey]?.[locale] ?? NOT_FOUND);
}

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
    const urls = buildSitemap([{ slug: "post", locale: "tr", updatedAt: now.toISOString() }], {
      contentPaths: CONTENT_PATHS,
      now,
    }).map((e) => e.url);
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
    const urls = buildSitemap([], { contentPaths: CONTENT_PATHS }).map((e) => e.url);
    expect(urls).not.toContain(`${PUBLIC_SITE_URL}/home`);
    expect(urls.some((url) => new URL(url).pathname.startsWith("/home"))).toBe(false);
  });

  it("lists only the content paths passed in and keeps the legal pages", () => {
    const urls = buildSitemap([], { contentPaths: ["/pricing"] }).map((e) => e.url);
    expect(urls).toEqual([
      `${PUBLIC_SITE_URL}/pricing`,
      `${PUBLIC_SITE_URL}/impressum`,
      `${PUBLIC_SITE_URL}/datenschutz`,
      `${PUBLIC_SITE_URL}/agb`,
    ]);
  });

  it("lists no content page by default; legal pages and blog posts stay", () => {
    const now = new Date("2026-12-04T00:00:00.000Z");
    const urls = buildSitemap([{ slug: "post", locale: "de", updatedAt: now.toISOString() }]).map((e) => e.url);
    expect(urls).toEqual([
      `${PUBLIC_SITE_URL}/blog/post`,
      `${PUBLIC_SITE_URL}/impressum`,
      `${PUBLIC_SITE_URL}/datenschutz`,
      `${PUBLIC_SITE_URL}/agb`,
    ]);
  });
});

describe("renderableContentPaths (AKK-450)", () => {
  it("lists a page published in every locale", async () => {
    const all = { tr: PUBLISHED, en: PUBLISHED, de: PUBLISHED };
    const paths = await renderableContentPaths(fetcher({ services: all, "blog-page": all }));
    expect(paths).toEqual(["/services", "/blog"]);
  });

  it("omits draft / missing pages (not-found in every locale)", async () => {
    expect(await renderableContentPaths(fetcher({}))).toEqual([]);
  });

  it("omits a page whose fetch is unavailable", async () => {
    const paths = await renderableContentPaths(
      fetcher({ about: { tr: UNAVAILABLE, en: UNAVAILABLE, de: UNAVAILABLE }, contact: { de: UNAVAILABLE } }),
    );
    expect(paths).toEqual([]);
  });

  it("omits a page when the fetcher rejects", async () => {
    const fetchPage = jest.fn(async () => {
      throw new Error("boom");
    });
    expect(await renderableContentPaths(fetchPage)).toEqual([]);
  });

  it("lists a page published in only one locale once", async () => {
    const paths = await renderableContentPaths(
      fetcher({ pricing: { en: PUBLISHED, tr: UNAVAILABLE }, "success-stories": { tr: PUBLISHED } }),
    );
    expect(paths).toEqual(["/pricing", "/success-stories"]);
  });

  it("checks every content page in every content locale, in parallel", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const fetchPage = jest.fn(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await Promise.resolve();
      inFlight -= 1;
      return NOT_FOUND;
    });
    await renderableContentPaths(fetchPage);
    expect(fetchPage).toHaveBeenCalledTimes(6 * 3);
    expect(maxInFlight).toBe(6 * 3);
    for (const pageKey of ["services", "pricing", "about", "contact", "success-stories", "blog-page"]) {
      for (const locale of ["tr", "en", "de"]) expect(fetchPage).toHaveBeenCalledWith(pageKey, locale);
    }
  });

  it("never checks the legal pages, home or fragments", async () => {
    const fetchPage = fetcher({});
    await renderableContentPaths(fetchPage);
    const keys = new Set(fetchPage.mock.calls.map(([pageKey]) => pageKey));
    for (const key of ["impressum", "datenschutz", "agb", "home", "header", "footer", "global-seo"]) {
      expect(keys.has(key as ContentPageKey)).toBe(false);
    }
  });
});
