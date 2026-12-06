import type { ContentLocale, ContentStatus, PageKey } from "./constants";

// Shapes from the AKK-323 API contract (backend PR #29).

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type PageContent = { [key: string]: JsonValue };

export interface PageSummary {
  id: string;
  pageKey: PageKey;
  locale: ContentLocale;
  status: ContentStatus;
  updatedBy: string | null;
  updatedAt: string;
}

export interface PageRow extends PageSummary {
  content: PageContent;
  createdAt: string;
}

export interface PublicPage {
  pageKey: PageKey;
  locale: ContentLocale;
  content: PageContent;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

export interface PublicBlogListItem {
  id: string;
  locale: ContentLocale;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  category: { slug: string; name: string } | null;
  author: { name: string; bio: string | null; avatarUrl: string | null } | null;
  metaTitle: string | null;
  metaDescription: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PublicBlogPost extends PublicBlogListItem {
  bodyMarkdown: string;
}

export interface PublicBlogList {
  data: PublicBlogListItem[];
  pagination: Pagination;
}

export interface PublicCategory {
  id: string;
  slug: string;
  name: string;
}

export interface SitemapEntry {
  slug: string;
  locale: ContentLocale;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  locale: ContentLocale;
  title: string;
  slug: string;
  excerpt: string | null;
  bodyMarkdown: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  categoryId: string | null;
  authorId: string | null;
  status: ContentStatus;
  publishedAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPostInput {
  locale: ContentLocale;
  title: string;
  slug: string;
  excerpt?: string | null;
  bodyMarkdown: string;
  coverImageKey?: string | null;
  categoryId?: string | null;
  authorId?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  status?: ContentStatus;
}

export type LocalizedName = Partial<Record<ContentLocale, string>>;

export interface BlogCategory {
  id: string;
  slug: string;
  name: LocalizedName;
  createdAt: string;
  updatedAt: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  bio: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type UploadPurpose = "blog-cover" | "author-avatar";

export interface ContentUploadResponse {
  key: string;
  url: string;
  upload: { url: string; fields: Record<string, string> };
}
