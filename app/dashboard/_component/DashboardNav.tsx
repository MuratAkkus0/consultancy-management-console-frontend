'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSession, signOut } from "@/lib/auth-client";
import { resetSocket } from "@/hooks/useSocket";
import { getMyConsultant } from "@/lib/api/me";
import { getMyRequiredDocuments } from "@/lib/api/documents";
import { getMyPayments } from "@/lib/api/payments";
import { detachPushSubscriptionOnLogout } from "@/lib/api/push";
import { getAdminStats } from "@/lib/adminStore";
import { getAdvisorStats } from "@/lib/advisorStore";
import { useContentAccess } from "@/components/site-content/admin/useContentAccess";
import { getMenuItems, type BadgeKey, type MenuItem, type NavRole } from "./nav";

export const COLLAPSE_KEY = "cm.sidebar.collapsed";

const collapseListeners = new Set<() => void>();

function subscribeCollapsed(listener: () => void) {
  collapseListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    collapseListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

export type BadgeCounts = Partial<Record<BadgeKey, number>>;

interface DashboardNavValue {
  isPending: boolean;
  role: NavRole | undefined;
  userName: string;
  items: MenuItem[];
  badges: BadgeCounts;
  isStudentNoConsultant: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<DashboardNavValue | null>(null);

export function useDashboardNav(): DashboardNavValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDashboardNav must be used inside <DashboardNavProvider>");
  return v;
}

function normalizeRole(role: string | undefined): NavRole | undefined {
  if (!role) return undefined;
  if (role === "admin" || role === "consultant") return role;
  return "student";
}

export default function DashboardNavProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession();
  const rawRole = !isPending && session
    ? ((session.user as Record<string, unknown>)?.role as string | undefined)
    : undefined;
  const role = normalizeRole(rawRole);
  const contentAccess = useContentAccess();
  const [consultantState, setConsultantState] = useState<boolean | null>(null);
  const [badges, setBadges] = useState<BadgeCounts>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Read from localStorage after hydration; the server snapshot is "expanded".
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const toggleCollapsed = useCallback(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, readCollapsed() ? "0" : "1");
    } catch {
      /* storage unavailable */
    }
    collapseListeners.forEach((l) => l());
  }, []);

  useEffect(() => {
    if (role !== "student") return;
    getMyConsultant()
      .then((c) => setConsultantState(!!c))
      .catch(() => setConsultantState(false));
  }, [role]);

  // Badge counts come only from existing data sources; 0/unknown renders nothing.
  useEffect(() => {
    if (!role) return;
    let cancelled = false;
    const set = (next: BadgeCounts) => {
      if (!cancelled) setBadges((prev) => ({ ...prev, ...next }));
    };
    if (role === "admin") {
      getAdminStats()
        .then((s) => set({ unassignedStudents: s.unassignedStudents, pendingApplications: s.pendingApplications }))
        .catch(() => {});
    } else if (role === "consultant") {
      getAdvisorStats()
        .then((s) => set({ pendingApplications: s.pendingApplications, unreadMessages: s.unreadMessages }))
        .catch(() => {});
    } else {
      getMyRequiredDocuments()
        .then((docs) => set({ missingDocuments: docs.filter((d) => !d.fulfilled).length }))
        .catch(() => {});
      getMyPayments(1, 100)
        .then((res) => set({ pendingPayments: res.data.filter((p) => p.status === "pending").length }))
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [role]);

  const items = useMemo(
    () => getMenuItems(role, contentAccess.status === "allowed"),
    [role, contentAccess.status],
  );

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);

  const logout = useCallback(async () => {
    setDrawerOpen(false);
    resetSocket();
    await detachPushSubscriptionOnLogout().catch(() => {});
    await signOut();
    window.location.href = "/";
  }, []);

  const userName = session
    ? `${session.user.firstName ?? ""} ${session.user.lastName ?? ""}`.trim() || session.user.email || ""
    : "";

  const value: DashboardNavValue = {
    isPending,
    role,
    userName,
    items,
    badges,
    isStudentNoConsultant: role === "student" && consultantState === false,
    drawerOpen,
    openDrawer,
    closeDrawer,
    collapsed,
    toggleCollapsed,
    logout,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
