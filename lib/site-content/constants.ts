// Site content (AKK-322). Mirrors the backend's site_content.constants.ts —
// the backend is the source of truth and rejects unknown keys with 400.

export const CONTENT_LOCALES = ["tr", "en", "de"] as const;
export type ContentLocale = (typeof CONTENT_LOCALES)[number];

/** Editable by admins and by consultants with `canManageContent`. */
export const PUBLIC_PAGE_KEYS = [
  "home",
  "services",
  "pricing",
  "about",
  "contact",
  "success-stories",
  "blog-page",
  "header",
  "footer",
  "global-seo",
] as const;

/** Editable by admins only; the backend answers 403 for everyone else. */
export const LEGAL_PAGE_KEYS = ["impressum", "datenschutz", "agb"] as const;

export const PAGE_KEYS = [...PUBLIC_PAGE_KEYS, ...LEGAL_PAGE_KEYS] as const;

export type PublicPageKey = (typeof PUBLIC_PAGE_KEYS)[number];
export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[number];
export type PageKey = (typeof PAGE_KEYS)[number];

export type ContentStatus = "draft" | "published";

/**
 * Stored page keys that are no longer rendered or edited (AKK-369, decision B
 * of AKK-367): `/` (the landing page) is the only home page and `/home`
 * permanently redirects to it (next.config.ts). The stored rows stay in the
 * backend, so the key remains valid for the API, but it has no public path and
 * the "Site content" admin hides it.
 */
export const RETIRED_PAGE_KEYS = ["home"] as const satisfies readonly PageKey[];
export type RetiredPageKey = (typeof RETIRED_PAGE_KEYS)[number];

export function isRetiredPageKey(value: unknown): value is RetiredPageKey {
  return typeof value === "string" && (RETIRED_PAGE_KEYS as readonly string[]).includes(value);
}

export function isPageKey(value: unknown): value is PageKey {
  return typeof value === "string" && (PAGE_KEYS as readonly string[]).includes(value);
}

export function isLegalPageKey(value: unknown): value is LegalPageKey {
  return typeof value === "string" && (LEGAL_PAGE_KEYS as readonly string[]).includes(value);
}

export function isContentLocale(value: unknown): value is ContentLocale {
  return typeof value === "string" && (CONTENT_LOCALES as readonly string[]).includes(value);
}

/**
 * Public path of each page key that renders as its own page. header, footer,
 * global-seo and blog-page are fragments used by other pages.
 *
 * `home` has no path: it is retired and `/` is the landing page (AKK-369).
 */
export const PAGE_PATHS: Partial<Record<PageKey, string>> = {
  services: "/services",
  pricing: "/pricing",
  about: "/about",
  contact: "/contact",
  "success-stories": "/success-stories",
  "blog-page": "/blog",
  impressum: "/impressum",
  datenschutz: "/datenschutz",
  agb: "/agb",
};

export const SLUG_PATTERN = /^[a-z0-9-]+$/;
export const MAX_MARKDOWN_LENGTH = 100_000;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Turns a title into a slug that satisfies {@link SLUG_PATTERN}. */
export function slugify(input: string): string {
  return input
    .toLocaleLowerCase("en")
    .replace(/ı/g, "i")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}
