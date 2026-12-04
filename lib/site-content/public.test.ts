import {
  REVALIDATE_SECONDS,
  backendBaseUrl,
  fetchBlogSitemap,
  fetchPublicBlogList,
  fetchPublicBlogPost,
  fetchPublicCategories,
  fetchPublicJson,
  fetchPublicPage,
} from "./public";

const ORIGINAL_ENV = process.env;
const mockFetch = jest.fn();

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV, BACKEND_URL: "https://api.example.com/", NEXT_PUBLIC_BACKEND_URL: "" };
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

function respond(status: number, body: unknown = {}) {
  mockFetch.mockResolvedValueOnce({ status, ok: status >= 200 && status < 300, json: async () => body });
}

describe("backendBaseUrl", () => {
  it("prefers BACKEND_URL, falls back to NEXT_PUBLIC_BACKEND_URL, strips slashes", () => {
    expect(backendBaseUrl()).toBe("https://api.example.com");
    process.env.BACKEND_URL = "";
    process.env.NEXT_PUBLIC_BACKEND_URL = "http://localhost:3001//";
    expect(backendBaseUrl()).toBe("http://localhost:3001");
    process.env.NEXT_PUBLIC_BACKEND_URL = "";
    expect(backendBaseUrl()).toBe("");
  });
});

describe("fetchPublicJson", () => {
  it("returns data and caches through the Next.js data cache", async () => {
    respond(200, { pageKey: "home" });
    await expect(fetchPublicJson("/api/v1/public/pages/home")).resolves.toEqual({ ok: true, data: { pageKey: "home" } });
    expect(mockFetch).toHaveBeenCalledWith("https://api.example.com/api/v1/public/pages/home", {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
  });

  it("maps 404 to not-found and other failures to unavailable", async () => {
    respond(404);
    await expect(fetchPublicJson("/x")).resolves.toEqual({ ok: false, reason: "not-found" });
    respond(500);
    await expect(fetchPublicJson("/x")).resolves.toEqual({ ok: false, reason: "unavailable" });
    mockFetch.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    await expect(fetchPublicJson("/x")).resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("does not call out without a configured backend", async () => {
    process.env.BACKEND_URL = "";
    await expect(fetchPublicJson("/x")).resolves.toEqual({ ok: false, reason: "unavailable" });
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe("endpoint helpers", () => {
  it("build the public URLs", async () => {
    for (let i = 0; i < 5; i++) respond(200, {});
    await fetchPublicPage("success-stories", "en");
    await fetchPublicBlogList("tr", { page: 2, limit: 12, category: "vize" });
    await fetchPublicBlogPost("a b", "de");
    await fetchPublicCategories("en");
    await fetchBlogSitemap();
    expect(mockFetch.mock.calls.map((c) => c[0])).toEqual([
      "https://api.example.com/api/v1/public/pages/success-stories?locale=en",
      "https://api.example.com/api/v1/public/blog?locale=tr&page=2&limit=12&category=vize",
      "https://api.example.com/api/v1/public/blog/a%20b?locale=de",
      "https://api.example.com/api/v1/public/blog/categories?locale=en",
      "https://api.example.com/api/v1/public/blog/sitemap",
    ]);
  });
});
