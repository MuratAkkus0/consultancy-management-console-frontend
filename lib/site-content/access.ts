import {
  LEGAL_PAGE_KEYS,
  PAGE_KEYS,
  PUBLIC_PAGE_KEYS,
  isLegalPageKey,
  isRetiredPageKey,
  type PageKey,
} from "./constants";

// UI-side access rules for the "Site content" area (AKK-322). The backend is
// the real gatekeeper (it re-reads the permission on every request); these
// only decide what the UI shows and which routes it lets a user open.

export interface ContentAccessSubject {
  role?: string | null;
  /** Top-level flag from GET /api/v1/me (always true for admins). */
  canManageContent?: boolean | null;
}

export function canAccessSiteContent(me: ContentAccessSubject | null | undefined): boolean {
  if (!me) return false;
  if (me.role === "admin") return true;
  return me.role === "consultant" && me.canManageContent === true;
}

/**
 * Legal pages (impressum/datenschutz/agb) are admin-only. Retired pages
 * (`home`, AKK-369) are not editable by anyone.
 */
export function canEditPage(me: ContentAccessSubject | null | undefined, pageKey: string): boolean {
  if (!canAccessSiteContent(me)) return false;
  if (isRetiredPageKey(pageKey)) return false;
  if (isLegalPageKey(pageKey)) return me?.role === "admin";
  return (PAGE_KEYS as readonly string[]).includes(pageKey);
}

export function editablePageKeys(me: ContentAccessSubject | null | undefined): PageKey[] {
  if (!canAccessSiteContent(me)) return [];
  const keys: PageKey[] = me?.role === "admin" ? [...PUBLIC_PAGE_KEYS, ...LEGAL_PAGE_KEYS] : [...PUBLIC_PAGE_KEYS];
  return keys.filter((key) => !isRetiredPageKey(key));
}
