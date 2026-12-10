import { scrubBrand } from "./brand";
import type { ContentLocale, PageKey } from "./constants";
import type {
  PublicBlogList,
  PublicBlogPost,
  PublicCategory,
  PublicPage,
  SitemapEntry,
} from "./types";

// Server-side readers for the public content endpoints (AKK-323). Responses go
// through the Next.js data cache for REVALIDATE_SECONDS, so the backend sees
// at most one request per URL per minute. They never throw: the caller gets
// `not-found` (render notFound()) or `unavailable` (render a fallback).

export const REVALIDATE_SECONDS = 60;

export type FetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not-found" | "unavailable" };

/** Server-side base URL of the backend (no trailing slash), or "" if unset. */
export function backendBaseUrl(): string {
  return (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "")
    .trim()
    .replace(/\/+$/, "");
}

export async function fetchPublicJson<T>(path: string): Promise<FetchResult<T>> {
  const base = backendBaseUrl();
  if (!base) return { ok: false, reason: "unavailable" };
  try {
    const res = await fetch(`${base}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (res.status === 404) return { ok: false, reason: "not-found" };
    if (!res.ok) return { ok: false, reason: "unavailable" };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

export async function fetchPublicPage(pageKey: PageKey, locale: ContentLocale) {
  const result = await fetchPublicJson<PublicPage>(
    `/api/v1/public/pages/${pageKey}?${query({ locale })}`,
  );
  return result.ok ? { ...result, data: scrubBrand(result.data) } : result;
}

export function fetchPublicBlogList(
  locale: ContentLocale,
  options: { page?: number; limit?: number; category?: string } = {},
) {
  return fetchPublicJson<PublicBlogList>(
    `/api/v1/public/blog?${query({ locale, ...options })}`,
  );
}

export function fetchPublicBlogPost(slug: string, locale: ContentLocale) {
  return fetchPublicJson<PublicBlogPost>(
    `/api/v1/public/blog/${encodeURIComponent(slug)}?${query({ locale })}`,
  );
}

export function fetchPublicCategories(locale: ContentLocale) {
  return fetchPublicJson<{ data: PublicCategory[] }>(
    `/api/v1/public/blog/categories?${query({ locale })}`,
  );
}

export function fetchBlogSitemap() {
  return fetchPublicJson<{ data: SitemapEntry[] }>(`/api/v1/public/blog/sitemap`);
}
