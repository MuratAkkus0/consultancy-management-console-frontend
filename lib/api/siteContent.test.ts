import * as api from "./siteContent";

const mockApiFetch = jest.fn();
const mockUploadToStorage = jest.fn();

jest.mock("./client", () => ({ apiFetch: (...args: unknown[]) => mockApiFetch(...args) }));
jest.mock("./upload", () => ({
  ...jest.requireActual("./upload"),
  uploadToStorage: (...args: unknown[]) => mockUploadToStorage(...args),
}));

beforeEach(() => {
  mockApiFetch.mockReset().mockResolvedValue({ ok: true });
  mockUploadToStorage.mockReset();
});

function lastCall(): [string, RequestInit | undefined] {
  return mockApiFetch.mock.calls[mockApiFetch.mock.calls.length - 1] as [string, RequestInit | undefined];
}

describe("pages", () => {
  it("lists, reads, saves, publishes and unpublishes", async () => {
    await api.listPages();
    expect(lastCall()[0]).toBe("/api/v1/site-content/pages");
    await api.listPages("de");
    expect(lastCall()[0]).toBe("/api/v1/site-content/pages?locale=de");

    await api.getPage("home", "en");
    expect(lastCall()[0]).toBe("/api/v1/site-content/pages/home/en");

    await api.savePage("home", "tr", { a: "b" });
    expect(lastCall()).toEqual(["/api/v1/site-content/pages/home/tr", { method: "PUT", body: '{"content":{"a":"b"}}' }]);
    await api.savePage("home", "tr", { a: "b" }, "published");
    expect(JSON.parse(String(lastCall()[1]?.body))).toEqual({ content: { a: "b" }, status: "published" });

    await api.publishPage("agb", "de");
    expect(lastCall()).toEqual(["/api/v1/site-content/pages/agb/de/publish", { method: "POST" }]);
    await api.unpublishPage("agb", "de");
    expect(lastCall()).toEqual(["/api/v1/site-content/pages/agb/de/unpublish", { method: "POST" }]);
  });
});

describe("blog posts", () => {
  it("builds filter queries without empty values", async () => {
    await api.listBlogPosts({ locale: "", status: "draft", page: 2, limit: 20 });
    expect(lastCall()[0]).toBe("/api/v1/site-content/blog/posts?status=draft&page=2&limit=20");
    await api.listBlogPosts();
    expect(lastCall()[0]).toBe("/api/v1/site-content/blog/posts");
  });

  it("calls every post endpoint with an encoded id", async () => {
    const input = { locale: "tr" as const, title: "T", slug: "t", bodyMarkdown: "x" };
    await api.getBlogPost("a/b");
    expect(lastCall()[0]).toBe("/api/v1/site-content/blog/posts/a%2Fb");
    await api.createBlogPost(input);
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/posts", { method: "POST", body: JSON.stringify(input) }]);
    await api.updateBlogPost("p1", { title: "N" });
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/posts/p1", { method: "PATCH", body: '{"title":"N"}' }]);
    await api.publishBlogPost("p1");
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/posts/p1/publish", { method: "POST" }]);
    await api.unpublishBlogPost("p1");
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/posts/p1/unpublish", { method: "POST" }]);
    await api.deleteBlogPost("p1");
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/posts/p1", { method: "DELETE" }]);
  });
});

describe("categories and authors", () => {
  it("calls the category endpoints", async () => {
    await api.listCategories();
    expect(lastCall()[0]).toBe("/api/v1/site-content/blog/categories");
    await api.createCategory({ slug: "vize", name: { tr: "Vize" } });
    expect(lastCall()[1]).toEqual({ method: "POST", body: '{"slug":"vize","name":{"tr":"Vize"}}' });
    await api.updateCategory("c1", { slug: "visa" });
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/categories/c1", { method: "PATCH", body: '{"slug":"visa"}' }]);
    await api.deleteCategory("c1");
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/categories/c1", { method: "DELETE" }]);
  });

  it("calls the author endpoints", async () => {
    await api.listAuthors();
    expect(lastCall()[0]).toBe("/api/v1/site-content/blog/authors");
    await api.createAuthor({ name: "Ada" });
    expect(lastCall()[1]).toEqual({ method: "POST", body: '{"name":"Ada"}' });
    await api.updateAuthor("a1", { bio: "x" });
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/authors/a1", { method: "PATCH", body: '{"bio":"x"}' }]);
    await api.deleteAuthor("a1");
    expect(lastCall()).toEqual(["/api/v1/site-content/blog/authors/a1", { method: "DELETE" }]);
  });
});

describe("uploadContentImage", () => {
  const file = new File(["img"], "cover.webp", { type: "image/webp" });
  const presigned = {
    key: "site-content/blog-covers/1.webp",
    url: "https://api.example.com/api/v1/public/media/site-content/blog-covers/1.webp",
    upload: { url: "https://bucket.s3.example.com", fields: { key: "site-content/blog-covers/1.webp" } },
  };

  it("requests a presigned POST, uploads the file and returns the key", async () => {
    mockApiFetch.mockResolvedValueOnce(presigned);
    mockUploadToStorage.mockResolvedValueOnce({ ok: true });

    await expect(api.uploadContentImage("blog-cover", file)).resolves.toEqual({
      ok: true,
      key: presigned.key,
      url: presigned.url,
    });
    expect(mockApiFetch).toHaveBeenCalledWith("/api/v1/site-content/uploads", {
      method: "POST",
      body: JSON.stringify({ purpose: "blog-cover", mimeType: "image/webp", sizeBytes: 3 }),
    });
    expect(mockUploadToStorage).toHaveBeenCalledWith(
      { method: "POST", url: presigned.upload.url, fields: presigned.upload.fields },
      file,
      "cover.webp",
    );
  });

  it("reports why storage refused the file", async () => {
    mockApiFetch.mockResolvedValueOnce(presigned);
    mockUploadToStorage.mockResolvedValueOnce({ ok: false, reason: "tooLarge", status: 400 });
    await expect(api.uploadContentImage("author-avatar", file)).resolves.toEqual({ ok: false, reason: "tooLarge" });
  });
});

describe("setConsultantContentPermission", () => {
  it("patches the admin-only endpoint with the user id", async () => {
    await api.setConsultantContentPermission("user-1", true);
    expect(lastCall()).toEqual([
      "/api/v1/consultants/user-1/content-permission",
      { method: "PATCH", body: '{"canManageContent":true}' },
    ]);
  });
});
