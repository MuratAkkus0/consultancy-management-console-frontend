jest.mock("server-only", () => ({}), { virtual: true });

const mockFetchPublicPage = jest.fn();
jest.mock("@/i18n/server", () => ({ getLocale: async () => "en" }));
jest.mock("./public", () => ({ fetchPublicPage: (...args: unknown[]) => mockFetchPublicPage(...args) }));

import { PUBLIC_SITE_URL } from "@/lib/site-config";
import { contentPageMetadata, loadPublicPage, seoFrom, seoMetadata } from "./server";

beforeEach(() => mockFetchPublicPage.mockReset());

describe("seo helpers", () => {
  it("reads seo blocks at a path or the top level", () => {
    const content = { seo: { title: "T", description: "D" }, title: "G", description: "GD" };
    expect(seoFrom(content)).toEqual({ title: "T", description: "D" });
    expect(seoFrom(content, "")).toEqual({ title: "G", description: "GD" });
    expect(seoFrom(null)).toEqual({ title: "", description: "" });
  });

  it("builds canonical and Open Graph metadata, omitting empty values", () => {
    expect(seoMetadata({ title: "T", description: "" }, "/about")).toEqual({
      title: "T",
      alternates: { canonical: `${PUBLIC_SITE_URL}/about` },
      openGraph: { title: "T", url: `${PUBLIC_SITE_URL}/about`, type: "website" },
    });
  });
});

describe("loadPublicPage", () => {
  it("fetches the page in the visitor's locale", async () => {
    mockFetchPublicPage.mockResolvedValue({ ok: false, reason: "not-found" });
    await expect(loadPublicPage("pricing")).resolves.toEqual({ locale: "en", result: { ok: false, reason: "not-found" } });
    expect(mockFetchPublicPage).toHaveBeenCalledWith("pricing", "en");
  });
});

describe("contentPageMetadata", () => {
  it("uses the page's own seo block", async () => {
    mockFetchPublicPage.mockResolvedValueOnce({ ok: true, data: { content: { seo: { title: "Pricing", description: "Plans" } } } });
    const meta = await contentPageMetadata("pricing", "/pricing");
    expect(meta.title).toBe("Pricing");
    expect(meta.description).toBe("Plans");
    expect(mockFetchPublicPage).toHaveBeenCalledTimes(1);
  });

  it("fills gaps from global-seo", async () => {
    mockFetchPublicPage
      .mockResolvedValueOnce({ ok: true, data: { content: { seo: { title: "About" } } } })
      .mockResolvedValueOnce({ ok: true, data: { content: { title: "Site", description: "Global description" } } });
    const meta = await contentPageMetadata("about", "/about");
    expect(meta.title).toBe("About");
    expect(meta.description).toBe("Global description");
    expect(mockFetchPublicPage).toHaveBeenLastCalledWith("global-seo", "en");
  });

  it("raises notFound for a missing or draft page", async () => {
    mockFetchPublicPage.mockResolvedValue({ ok: false, reason: "not-found" });
    await expect(contentPageMetadata("services", "/services")).rejects.toThrow();
  });

  it("keeps a missing page renderable when the caller opts out of the 404", async () => {
    mockFetchPublicPage.mockResolvedValue({ ok: false, reason: "not-found" });
    const meta = await contentPageMetadata("blog-page", "/blog", { missingIsNotFound: false });
    expect(meta.alternates).toEqual({ canonical: `${PUBLIC_SITE_URL}/blog` });
    expect(meta.robots).toBeUndefined();
  });

  it("marks the page noindex when the backend is unreachable", async () => {
    mockFetchPublicPage.mockResolvedValue({ ok: false, reason: "unavailable" });
    const meta = await contentPageMetadata("services", "/services");
    expect(meta.title).toBeUndefined();
    expect(meta.alternates).toEqual({ canonical: `${PUBLIC_SITE_URL}/services` });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });
});
