import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BlogPostForm, { EMPTY_BLOG_FORM, toBlogInput, validateBlogForm } from "./BlogPostForm";
import { ApiError } from "@/lib/api/client";
import * as siteContentApi from "@/lib/api/siteContent";

const translate = (key: string) => key;
const mockReplace = jest.fn();
jest.mock("@/i18n/client", () => ({ useTranslations: () => translate, useLocale: () => ({ locale: "en" }) }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock("@/lib/api/siteContent", () => ({
  listCategories: jest.fn(),
  listAuthors: jest.fn(),
  getBlogPost: jest.fn(),
  createBlogPost: jest.fn(),
  updateBlogPost: jest.fn(),
  publishBlogPost: jest.fn(),
  unpublishBlogPost: jest.fn(),
  uploadContentImage: jest.fn(),
}));

const api = siteContentApi as jest.Mocked<typeof siteContentApi>;

const savedPost = {
  id: "p1",
  locale: "tr" as const,
  title: "Almanya Vize Rehberi",
  slug: "almanya-vize-rehberi",
  excerpt: null,
  bodyMarkdown: "# Hi",
  coverImageKey: null,
  coverImageUrl: null,
  categoryId: null,
  authorId: null,
  status: "draft" as const,
  publishedAt: null,
  metaTitle: null,
  metaDescription: null,
  createdBy: null,
  updatedBy: null,
  createdAt: "2026-12-04T00:00:00.000Z",
  updatedAt: "2026-12-04T00:00:00.000Z",
};

beforeEach(() => {
  jest.resetAllMocks();
  api.listCategories.mockResolvedValue({ data: [] });
  api.listAuthors.mockResolvedValue({ data: [] });
});

describe("validateBlogForm", () => {
  it("requires title, a valid slug and a body", () => {
    expect(validateBlogForm(EMPTY_BLOG_FORM)).toEqual({
      title: "validation.titleRequired",
      slug: "validation.slugRequired",
      bodyMarkdown: "validation.bodyRequired",
    });
    expect(validateBlogForm({ ...EMPTY_BLOG_FORM, title: "T", slug: "Bad Slug!", bodyMarkdown: "x" })).toEqual({
      slug: "validation.slugInvalid",
    });
    expect(
      validateBlogForm({ ...EMPTY_BLOG_FORM, title: "T", slug: "ok", bodyMarkdown: "x".repeat(100_001) }),
    ).toEqual({ bodyMarkdown: "validation.bodyTooLong" });
    expect(validateBlogForm({ ...EMPTY_BLOG_FORM, title: "T", slug: "ok-1", bodyMarkdown: "x" })).toEqual({});
  });

  it("maps empty optional fields to null", () => {
    expect(toBlogInput({ ...EMPTY_BLOG_FORM, title: " T ", slug: "t", bodyMarkdown: "b", excerpt: "  " })).toEqual({
      locale: "tr",
      title: "T",
      slug: "t",
      excerpt: null,
      bodyMarkdown: "b",
      coverImageKey: null,
      categoryId: null,
      authorId: null,
      metaTitle: null,
      metaDescription: null,
    });
  });
});

describe("BlogPostForm", () => {
  it("shows validation errors and does not call the API", async () => {
    render(<BlogPostForm />);
    fireEvent.click(screen.getByText("actions.saveDraft"));
    expect(await screen.findByText("validation.titleRequired")).toBeInTheDocument();
    expect(screen.getByText("validation.bodyRequired")).toBeInTheDocument();
    expect(api.createBlogPost).not.toHaveBeenCalled();
  });

  it("derives the slug from the title and creates a draft", async () => {
    api.createBlogPost.mockResolvedValue(savedPost);
    render(<BlogPostForm />);
    fireEvent.change(screen.getByLabelText("blog.fields.title"), { target: { value: "Almanya Vize Rehberi" } });
    expect(screen.getByLabelText("blog.fields.slug")).toHaveValue("almanya-vize-rehberi");
    fireEvent.change(screen.getByLabelText("blog.fields.body"), { target: { value: "# Hi" } });
    fireEvent.click(screen.getByText("actions.saveDraft"));

    await waitFor(() => expect(api.createBlogPost).toHaveBeenCalled());
    expect(api.createBlogPost.mock.calls[0][0]).toMatchObject({
      title: "Almanya Vize Rehberi",
      slug: "almanya-vize-rehberi",
      bodyMarkdown: "# Hi",
      status: "draft",
    });
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/dashboard/site-content/blog/p1"));
  });

  it("shows a slug conflict from the backend on the slug field", async () => {
    api.createBlogPost.mockRejectedValue(new ApiError(409, "Slug already exists"));
    render(<BlogPostForm />);
    fireEvent.change(screen.getByLabelText("blog.fields.title"), { target: { value: "Taken" } });
    fireEvent.change(screen.getByLabelText("blog.fields.body"), { target: { value: "x" } });
    fireEvent.click(screen.getByText("actions.publish"));
    expect(await screen.findByText("validation.slugTaken")).toBeInTheDocument();
  });

  it("loads an existing post and publishes it after saving", async () => {
    api.getBlogPost.mockResolvedValue(savedPost);
    api.updateBlogPost.mockResolvedValue(savedPost);
    api.publishBlogPost.mockResolvedValue({ ...savedPost, status: "published" });
    render(<BlogPostForm postId="p1" />);
    expect(await screen.findByDisplayValue("Almanya Vize Rehberi")).toBeInTheDocument();
    fireEvent.click(screen.getByText("actions.publish"));
    await waitFor(() => expect(api.publishBlogPost).toHaveBeenCalledWith("p1"));
    expect(api.updateBlogPost).toHaveBeenCalledWith("p1", expect.objectContaining({ slug: "almanya-vize-rehberi" }));
    expect(await screen.findByText("editor.published")).toBeInTheDocument();
  });

  it("renders the Markdown preview without raw HTML", async () => {
    render(<BlogPostForm />);
    fireEvent.change(screen.getByLabelText("blog.fields.body"), {
      target: { value: "**bold** <img src=x onerror=alert(1)> [x](javascript:alert(1))" },
    });
    fireEvent.click(screen.getByText("blog.preview"));
    const bold = await screen.findByText("bold");
    expect(bold.tagName).toBe("STRONG");
    const preview = bold.closest(".markdown-body") as HTMLElement;
    expect(preview.querySelector("img")).toBeNull();
    expect(preview.innerHTML).not.toMatch(/javascript:|onerror/i);
  });
});
