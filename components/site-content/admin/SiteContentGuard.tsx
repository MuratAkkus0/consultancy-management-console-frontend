"use client";

import type { ReactNode } from "react";
import { ContentSubjectContext, Forbidden, Spinner } from "./ui";
import { useContentAccess } from "./useContentAccess";

export { useContentSubject } from "./ui";

/**
 * Route guard for /dashboard/site-content/*: admins and consultants with
 * canManageContent see the area; everyone else gets a 403 page, also when
 * they open a URL directly. The backend enforces the same rule on every call.
 */
export default function SiteContentGuard({ children }: { children: ReactNode }) {
  const access = useContentAccess();
  if (access.status === "loading") return <Spinner />;
  if (access.status === "denied") return <Forbidden />;
  return <ContentSubjectContext.Provider value={access.subject}>{children}</ContentSubjectContext.Provider>;
}
