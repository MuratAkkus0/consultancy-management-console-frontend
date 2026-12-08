'use client';

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Search, UserCog } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { SITE_NAME } from "@/lib/site-config";
import { useDashboardNav } from "./DashboardNav";
import { useNavLabel } from "./Sidebar";
import { MESSAGES_ROUTE, findActiveItem, isMessagePath } from "./nav";

function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** Search slot. Renders nothing until a search feature exists (no dead UI). */
export function SearchSlot({ enabled = false }: { enabled?: boolean }) {
  const t = useTranslations("dashboard");
  if (!enabled) return null;
  return (
    <div role="search" className="relative hidden md:block md:w-[32vw] xl:w-80">
      <label htmlFor="dashboard-search" className="sr-only">{t("sidebar.search")}</label>
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-2" aria-hidden="true" />
      <input
        id="dashboard-search"
        type="search"
        placeholder={t("sidebar.searchPlaceholder")}
        className="h-10 w-full rounded-[--radius-control] border border-line-strong bg-white ps-9 pe-3 text-sm text-ink placeholder:text-muted-2"
      />
    </div>
  );
}

function UserMenu() {
  const t = useTranslations("dashboard");
  const { role, userName, logout } = useDashboardNav();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLAnchorElement>(null);
  const pathname = usePathname();
  // Closes automatically when the route changes.
  const open = openPath === pathname;

  useEffect(() => {
    if (!open) return;
    firstItemRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPath(null);
        triggerRef.current?.focus();
      }
    };
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenPath(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  if (!role) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("sidebar.userMenu")}
        onClick={() => setOpenPath(open ? null : pathname)}
        className="flex min-h-11 items-center gap-2 rounded-[--radius-control] px-1.5 hover:bg-canvas-app"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-sm font-medium text-primary-dark" aria-hidden="true">
          {initialsOf(userName)}
        </span>
        <span className="hidden min-w-0 text-start lg:block">
          <span className="block max-w-40 truncate text-sm font-medium leading-5 text-ink">{userName}</span>
          <span className="block text-xs leading-4 text-muted">{t(`sidebar.roles.${role}`)}</span>
        </span>
        <ChevronDown className="hidden size-4 text-muted-2 lg:block" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t("sidebar.userMenu")}
          className="absolute end-0 top-full z-40 mt-2 w-56 rounded-[--radius-panel] border border-line bg-white p-1 shadow-elevated"
        >
          <Link
            ref={firstItemRef}
            role="menuitem"
            href="/dashboard/profile"
            className="flex min-h-11 items-center gap-3 rounded-[--radius-control] px-3 text-sm text-ink hover:bg-canvas-app"
          >
            <UserCog className="size-4 text-muted" aria-hidden="true" />
            {t("sidebar.profilim")}
          </Link>
          <button
            role="menuitem"
            type="button"
            data-dashboard-logout
            onClick={logout}
            className="flex min-h-11 w-full items-center gap-3 rounded-[--radius-control] px-3 text-sm text-ink hover:bg-canvas-app"
          >
            <LogOut className="size-4 text-muted" aria-hidden="true" />
            {t("sidebar.logout")}
          </button>
        </div>
      )}
    </div>
  );
}

export default function DashboardHeader() {
  const pathname = usePathname();
  const t = useTranslations("dashboard");
  const labelOf = useNavLabel();
  const { items, role, badges, openDrawer, drawerOpen } = useDashboardNav();
  const active = findActiveItem(pathname, items);
  const onMessagePage = isMessagePath(pathname);

  const isDetail = !!active && pathname !== active.href;
  const unread = badges.unreadMessages ?? 0;
  const bellHref = role ? MESSAGES_ROUTE[role] : undefined;
  const showBell = role === "consultant" && !!bellHref;

  return (
    <header className="dashboard-header sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/92 px-4 backdrop-blur md:px-6 xl:px-8">
      {!onMessagePage && (
        <button
          type="button"
          onClick={openDrawer}
          aria-expanded={drawerOpen}
          aria-controls="dashboard-navigation"
          aria-label={t("sidebar.openMenu")}
          className="flex size-11 shrink-0 items-center justify-center rounded-[--radius-control] text-ink hover:bg-canvas-app lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      )}

      <span className="truncate text-[15px] font-semibold text-ink md:hidden">{SITE_NAME}</span>

      {active && (
        <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
          <ol className="flex items-center gap-2 text-sm text-muted">
            <li className="truncate">{t(`sidebar.groups.${active.group}`)}</li>
            <li aria-hidden="true">/</li>
            {isDetail ? (
              <>
                <li className="truncate">
                  <Link href={active.href} className="hover:text-ink">{labelOf(active)}</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="truncate font-medium text-ink">{t("sidebar.detail")}</li>
              </>
            ) : (
              <li aria-current="page" className="truncate font-medium text-ink">{labelOf(active)}</li>
            )}
          </ol>
        </nav>
      )}

      <div className="ms-auto flex items-center gap-1 md:gap-2">
        <SearchSlot enabled={false} />
        {showBell && bellHref && (
          <Link
            href={bellHref}
            aria-label={`${t("sidebar.notifications")}${unread > 0 ? `, ${unread}` : ""}`}
            className="relative flex size-11 items-center justify-center rounded-[--radius-control] text-ink hover:bg-canvas-app"
          >
            <Bell className="size-5" aria-hidden="true" />
            {unread > 0 && <span className="absolute end-2.5 top-2.5 size-2 rounded-full bg-primary" aria-hidden="true" />}
          </Link>
        )}
        <UserMenu />
      </div>
    </header>
  );
}
