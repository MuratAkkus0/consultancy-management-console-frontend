'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from "@/i18n/client";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { SITE_NAME } from "@/lib/site-config";
import { useDashboardNav } from "./DashboardNav";
import { findActiveItem, groupMenu, type MenuItem } from "./nav";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useNavLabel() {
  const t = useTranslations("dashboard");
  const tKassenbuch = useTranslations("kassenbuch");
  const tApplications = useTranslations("applications");
  return (item: MenuItem): string =>
    item.label ??
    (item.translationNs === "kassenbuch"
      ? tKassenbuch("title")
      : item.translationNs === "applications"
        ? tApplications("title")
        : t(`sidebar.${item.key}`));
}

function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export default function DashboardSidebar() {
  const pathname = usePathname();
  const t = useTranslations("dashboard");
  const labelOf = useNavLabel();
  const {
    isPending, role, userName, items, badges, isStudentNoConsultant,
    drawerOpen, closeDrawer, collapsed, toggleCollapsed, logout,
  } = useDashboardNav();
  const asideRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const active = findActiveItem(pathname, items);
  const groups = groupMenu(items);

  // Close on navigation.
  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  // Close when the viewport crosses up to >= 1024.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) closeDrawer();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeDrawer]);

  // Scroll lock, focus management, focus trap and Esc while the drawer is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const trigger = document.querySelector<HTMLElement>('button[aria-controls="dashboard-navigation"]');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus once the drawer is laid out and visible.
    const raf = requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
        return;
      }
      if (e.key !== "Tab" || !asideRef.current) return;
      const nodes = Array.from(asideRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (current === first || !asideRef.current.contains(current))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !asideRef.current.contains(current))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [drawerOpen, closeDrawer]);

  const groupLabel = (g: string) => t(`sidebar.groups.${g}`);

  return (
    <>
      <div
        data-testid="dashboard-scrim"
        aria-hidden="true"
        onClick={closeDrawer}
        className={`fixed inset-0 z-40 bg-slate-900/50 transition-opacity duration-300 ${
          drawerOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      <aside
        ref={asideRef}
        id="dashboard-navigation"
        data-open={drawerOpen}
        {...(drawerOpen ? { role: "dialog", "aria-modal": true, "aria-label": t("sidebar.mainNav") } : {})}
        className="dashboard-navigation"
      >
        {/* Brand row */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-3 no-underline" aria-label={SITE_NAME}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[--radius-control] bg-primary text-sm font-semibold text-white" aria-hidden="true">
              {SITE_NAME.slice(0, 2).toUpperCase()}
            </span>
            <span className="rail-hide truncate text-[15px] font-semibold text-white">{SITE_NAME}</span>
          </Link>
          {drawerOpen && (
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeDrawer}
              aria-label={t("sidebar.closeMenu")}
              className="flex size-11 shrink-0 items-center justify-center rounded-[--radius-control] text-sidebar-text hover:bg-white/6 hover:text-white"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav aria-label={t("sidebar.mainNav")} className="dashboard-navigation-links min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {isPending && (
            <div className="space-y-2" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton h-11 opacity-20" />
              ))}
            </div>
          )}
          {!isPending && !isStudentNoConsultant && groups.map((g) => (
            <div key={g.group} className="mb-3 last:mb-0">
              <span
                id={`nav-group-${g.group}`}
                className="rail-hide mb-1 block px-3 text-[11px] font-semibold uppercase leading-4 tracking-[0.06em] text-sidebar-muted"
              >
                {groupLabel(g.group)}
              </span>
              <ul aria-labelledby={`nav-group-${g.group}`} className="m-0 list-none p-0">
                {g.items.map((item) => {
                  const isActive = active?.key === item.key && active?.href === item.href;
                  const count = item.badgeKey ? badges[item.badgeKey] ?? 0 : 0;
                  const label = labelOf(item);
                  return (
                    <li key={`${item.key}-${item.href}`}>
                      <Link
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className="nav-item"
                      >
                        <item.icon className="nav-icon size-[18px] shrink-0" aria-hidden="true" />
                        <span className="rail-hide rail-label min-w-0 flex-1 truncate">{label}</span>
                        {count > 0 && (
                          <>
                            <span className="rail-badge ms-auto min-w-[22px] items-center justify-center rounded-full bg-sidebar-raised px-1.5 text-xs font-semibold tabular-nums leading-5 text-primary-light">
                              <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
                            </span>
                            <span className="rail-dot absolute end-2 top-2 size-2 rounded-full bg-sidebar-accent" aria-hidden="true" />
                            <span className="sr-only">, {count > 99 ? "99+" : count}</span>
                          </>
                        )}
                        <span className="nav-tip" aria-hidden="true">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!isPending && isStudentNoConsultant && (
            <div role="status" className="rounded-[--radius-control] bg-sidebar-raised p-3 text-sm text-sidebar-text">
              {t("sidebar.waitingForAdvisor")}
            </div>
          )}
        </nav>

        {/* Collapse (>= lg only) */}
        <div className="hidden shrink-0 px-3 pb-2 lg:block">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-pressed={collapsed}
            aria-label={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            className="nav-item w-full"
          >
            {collapsed
              ? <PanelLeftOpen className="nav-icon size-[18px] shrink-0" aria-hidden="true" />
              : <PanelLeftClose className="nav-icon size-[18px] shrink-0" aria-hidden="true" />}
            <span className="rail-hide">{collapsed ? t("sidebar.expand") : t("sidebar.collapse")}</span>
          </button>
        </div>

        {/* User block */}
        {!isPending && role && (
          <div className="flex shrink-0 items-center gap-3 border-t border-white/10 p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-raised text-sm font-medium text-primary-light" aria-hidden="true">
              {initialsOf(userName)}
            </span>
            <div className="rail-hide min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{userName}</p>
              <p className="truncate text-xs text-sidebar-muted">{t(`sidebar.roles.${role}`)}</p>
            </div>
            <button
              type="button"
              data-dashboard-logout
              onClick={logout}
              aria-label={t("sidebar.logout")}
              className="flex size-11 shrink-0 items-center justify-center rounded-[--radius-control] text-sidebar-text hover:bg-white/6 hover:text-white"
            >
              <LogOut className="size-[18px]" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
