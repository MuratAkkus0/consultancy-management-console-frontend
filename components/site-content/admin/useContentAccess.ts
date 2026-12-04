"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getMe } from "@/lib/api/me";
import { canAccessSiteContent, type ContentAccessSubject } from "@/lib/site-content/access";

export type ContentAccessState =
  | { status: "loading"; subject: null }
  | { status: "allowed"; subject: ContentAccessSubject }
  | { status: "denied"; subject: ContentAccessSubject | null };

/**
 * Whether the signed-in user may use the "Site content" area. Admins are
 * allowed from the session alone; for consultants the permission is read
 * from GET /api/v1/me (never cached in the session, so a revocation applies
 * on the next page load). Everyone else is denied without a request.
 */
export function useContentAccess(): ContentAccessState {
  const { data: session, isPending } = useSession();
  const role = session ? ((session.user as { role?: string }).role ?? null) : null;
  const [consultantAccess, setConsultantAccess] = useState<{ role: string; allowed: boolean } | null>(null);

  useEffect(() => {
    if (role !== "consultant") return;
    let cancelled = false;
    getMe()
      .then((me) => {
        if (!cancelled) setConsultantAccess({ role: "consultant", allowed: canAccessSiteContent(me) });
      })
      .catch(() => {
        if (!cancelled) setConsultantAccess({ role: "consultant", allowed: false });
      });
    return () => {
      cancelled = true;
    };
  }, [role]);

  if (isPending) return { status: "loading", subject: null };
  if (!session || !role) return { status: "denied", subject: null };
  if (role === "admin") return { status: "allowed", subject: { role, canManageContent: true } };
  if (role !== "consultant") return { status: "denied", subject: { role, canManageContent: false } };
  if (!consultantAccess) return { status: "loading", subject: null };
  const subject = { role, canManageContent: consultantAccess.allowed };
  return consultantAccess.allowed ? { status: "allowed", subject } : { status: "denied", subject };
}
