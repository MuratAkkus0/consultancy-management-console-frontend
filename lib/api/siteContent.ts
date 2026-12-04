import { apiFetch } from "./client";
import { toUploadTarget, uploadToStorage, type UploadFailure } from "./upload";
import type { ContentLocale, ContentStatus, PageKey } from "@/lib/site-content/constants";
import type {
  BlogAuthor,
  BlogCategory,
  BlogPost,
  BlogPostInput,
  ContentUploadResponse,
  LocalizedName,
  PageContent,
  PageRow,
  PageSummary,
  Pagination,
  UploadPurpose,
} from "@/lib/site-content/types";

// Management API for the "Site content" admin area (AKK-323 contract).
// Session cookie auth; admins and consultants with canManageContent.

const BASE = "/api/v1/site-content";

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

// ── Pages ────────────────────────────────────────────────────────────────

export function listPages(locale?: ContentLocale): Promise<{ data: PageSummary[] }> {
  return apiFetch(`${BASE}/pages${query({ locale })}`);
}

export function getPage(pageKey: PageKey, locale: ContentLocale): Promise<PageRow> {
  return apiFetch(`${BASE}/pages/${pageKey}/${locale}`);
}

export function savePage(
  pageKey: PageKey,
  locale: ContentLocale,
  content: PageContent,
  status?: ContentStatus,
): Promise<PageRow> {
  return apiFetch(`${BASE}/pages/${pageKey}/${locale}`, {
    method: "PUT",
    body: JSON.stringify(status ? { content, status } : { content }),
  });
}

export function publishPage(pageKey: PageKey, locale: ContentLocale): Promise<PageRow> {
  return apiFetch(`${BASE}/pages/${pageKey}/${locale}/publish`, { method: "POST" });
}

export function unpublishPage(pageKey: PageKey, locale: ContentLocale): Promise<PageRow> {
  return apiFetch(`${BASE}/pages/${pageKey}/${locale}/unpublish`, { method: "POST" });
}

// ── Blog posts ───────────────────────────────────────────────────────────

export interface BlogPostFilters {
  locale?: ContentLocale | "";
  status?: ContentStatus | "";
  categoryId?: string;
  page?: number;
  limit?: number;
}

export function listBlogPosts(
  filters: BlogPostFilters = {},
): Promise<{ data: BlogPost[]; pagination: Pagination }> {
  return apiFetch(`${BASE}/blog/posts${query({ ...filters })}`);
}

export function getBlogPost(id: string): Promise<BlogPost> {
  return apiFetch(`${BASE}/blog/posts/${encodeURIComponent(id)}`);
}

export function createBlogPost(input: BlogPostInput): Promise<BlogPost> {
  return apiFetch(`${BASE}/blog/posts`, { method: "POST", body: JSON.stringify(input) });
}

export function updateBlogPost(id: string, input: Partial<BlogPostInput>): Promise<BlogPost> {
  return apiFetch(`${BASE}/blog/posts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function publishBlogPost(id: string): Promise<BlogPost> {
  return apiFetch(`${BASE}/blog/posts/${encodeURIComponent(id)}/publish`, { method: "POST" });
}

export function unpublishBlogPost(id: string): Promise<BlogPost> {
  return apiFetch(`${BASE}/blog/posts/${encodeURIComponent(id)}/unpublish`, { method: "POST" });
}

export function deleteBlogPost(id: string): Promise<{ id: string }> {
  return apiFetch(`${BASE}/blog/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// ── Categories ───────────────────────────────────────────────────────────

export function listCategories(): Promise<{ data: BlogCategory[] }> {
  return apiFetch(`${BASE}/blog/categories`);
}

export function createCategory(input: { slug: string; name: LocalizedName }): Promise<BlogCategory> {
  return apiFetch(`${BASE}/blog/categories`, { method: "POST", body: JSON.stringify(input) });
}

export function updateCategory(
  id: string,
  input: Partial<{ slug: string; name: LocalizedName }>,
): Promise<BlogCategory> {
  return apiFetch(`${BASE}/blog/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteCategory(id: string): Promise<unknown> {
  return apiFetch(`${BASE}/blog/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// ── Authors ──────────────────────────────────────────────────────────────

export interface AuthorInput {
  name: string;
  bio?: string | null;
  avatarKey?: string | null;
  userId?: string | null;
}

export function listAuthors(): Promise<{ data: BlogAuthor[] }> {
  return apiFetch(`${BASE}/blog/authors`);
}

export function createAuthor(input: AuthorInput): Promise<BlogAuthor> {
  return apiFetch(`${BASE}/blog/authors`, { method: "POST", body: JSON.stringify(input) });
}

export function updateAuthor(id: string, input: Partial<AuthorInput>): Promise<BlogAuthor> {
  return apiFetch(`${BASE}/blog/authors/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteAuthor(id: string): Promise<unknown> {
  return apiFetch(`${BASE}/blog/authors/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// ── Image upload (presigned POST) ────────────────────────────────────────

export type ContentImageUploadResult =
  | { ok: true; key: string; url: string }
  | { ok: false; reason: UploadFailure };

/**
 * Requests a presigned POST for a cover/avatar image, uploads the file
 * straight to storage and returns the key to send as coverImageKey/avatarKey.
 * The backend checks the stored object (type and size) when the key is saved.
 */
export async function uploadContentImage(
  purpose: UploadPurpose,
  file: File,
): Promise<ContentImageUploadResult> {
  const presigned = await apiFetch<ContentUploadResponse>(`${BASE}/uploads`, {
    method: "POST",
    body: JSON.stringify({ purpose, mimeType: file.type, sizeBytes: file.size }),
  });
  const result = await uploadToStorage(toUploadTarget(presigned), file, file.name);
  if (!result.ok) return { ok: false, reason: result.reason };
  return { ok: true, key: presigned.key, url: presigned.url };
}

// ── Consultant permission (admin only) ───────────────────────────────────

/** `userId` is the consultant's user id (the id in GET /api/v1/consultants). */
export function setConsultantContentPermission(
  userId: string,
  canManageContent: boolean,
): Promise<{ canManageContent: boolean }> {
  return apiFetch(`/api/v1/consultants/${encodeURIComponent(userId)}/content-permission`, {
    method: "PATCH",
    body: JSON.stringify({ canManageContent }),
  });
}
