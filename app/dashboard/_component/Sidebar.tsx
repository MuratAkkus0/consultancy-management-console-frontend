'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from "@/i18n/client";
import {
  CalendarCheck,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Upload,
  UserCog,
  Users,
  Receipt,
  Globe,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { resetSocket } from "@/hooks/useSocket";
import { getMyConsultant } from "@/lib/api/me";
import { detachPushSubscriptionOnLogout } from "@/lib/api/push";
import { SITE_NAME } from "@/lib/site-config";
import { useContentAccess } from "@/components/site-content/admin/useContentAccess";

interface MenuItem {
  key: string;
  href: string;
  icon: React.ElementType;
  label?: string;
  translationNs?: string;
}

export default function DashboardSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const isMessagePage = pathname === '/dashboard/messages' || pathname === '/dashboard/danisman-mesajlar';
  const t = useTranslations("dashboard");
  const tKassenbuch = useTranslations("kassenbuch");
  const tApplications = useTranslations("applications");
  const { data: session, isPending } = useSession();
  const [consultantState, setConsultantState] = useState<boolean | null>(null);
  const role = !isPending && session
    ? (session.user as Record<string, unknown>)?.role as string | undefined
    : undefined;
  const hasConsultant = role !== "student" ? true : consultantState;
  // "Site content": admins, and consultants an admin has granted it to.
  const contentAccess = useContentAccess();
  const siteContentItem: MenuItem = { key: 'siteContent', href: '/dashboard/site-content', icon: Globe };

  useEffect(() => {
    if (role !== "student") return;
    getMyConsultant()
      .then((c) => setConsultantState(!!c))
      .catch(() => setConsultantState(false));
  }, [role]);

  const adminMenu: MenuItem[] = [
    { key: 'dashboard', href: '/dashboard/admin', icon: LayoutDashboard },
    { key: 'kurslarim', href: '/dashboard/admin/courses', icon: GraduationCap },
    { key: 'adminStudents', href: '/dashboard/admin/ogrenciler', icon: Users },
    { key: 'adminApplications', href: '/dashboard/admin/basvurular', icon: FileText, translationNs: 'applications' },
    { key: 'adminAppointments', href: '/dashboard/admin/randevular', icon: CalendarCheck, label: 'Randevular' },
    { key: 'adminAdvisors', href: '/dashboard/admin/danismanlar', icon: UserCog },
    { key: 'adminPayments', href: '/dashboard/admin/payments', icon: CreditCard },
    { key: 'kassenbuch', href: '/dashboard/admin/kassenbuch', icon: Receipt, translationNs: 'kassenbuch' },
    { key: 'rechnung', href: '/dashboard/admin/rechnung', icon: FileText, label: 'Rechnung' },
    siteContentItem,
    { key: 'profilim', href: '/dashboard/profile', icon: UserCog },
  ];

  const studentMenu: MenuItem[] = [
    { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
    { key: 'basvurularim', href: '/dashboard/applications', icon: FileText },
    { key: 'belgelerim', href: '/dashboard/documents', icon: Upload },
    { key: 'randevularim', href: '/dashboard/appointments', icon: CalendarCheck },
    { key: 'mesajlarim', href: '/dashboard/messages', icon: MessageSquare },
    { key: 'odemelerim', href: '/dashboard/payments', icon: CreditCard },
    { key: 'kurslarim', href: '/dashboard/courses', icon: GraduationCap },
    { key: 'profilim', href: '/dashboard/profile', icon: UserCog },
  ];

  const advisorMenu: MenuItem[] = [
    { key: 'dashboard', href: '/dashboard/danisman', icon: LayoutDashboard },
    { key: 'advisorApplications', href: '/dashboard/basvurular', icon: FileText, translationNs: 'applications' },
    { key: 'kurslarim', href: '/dashboard/advisor-courses', icon: GraduationCap },
    { key: 'advisorStudents', href: '/dashboard/danisman-ogrenciler', icon: Users },
    { key: 'advisorAppointments', href: '/dashboard/danisman-randevular', icon: CalendarCheck },
    { key: 'advisorMessages', href: '/dashboard/danisman-mesajlar', icon: MessageSquare },
    ...(contentAccess.status === "allowed" ? [siteContentItem] : []),
    { key: 'profilim', href: '/dashboard/profile', icon: UserCog },
  ];

  const isStudentNoConsultant = role === "student" && hasConsultant === false;
  const menuItems = role === "admin" ? adminMenu  : role === "consultant" ? advisorMenu : studentMenu;

  const closeMenu = () => setIsOpen(false);
  const openMenu = () => setIsOpen(true);

  const handleLogout = async () => {
    closeMenu();
    resetSocket();
    await detachPushSubscriptionOnLogout().catch(() => {});
    await signOut();
    window.location.href = "/";
  };

  // Sayfa boyutu değişince otomatik kapatma
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && isOpen) {
        closeMenu();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  // Body'ye scroll engelleme
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <>
      {/* Mobil Menü Butonu */}
      {!isMessagePage && <button
        onClick={openMenu}
        className="fixed top-4 left-4 z-50 md:hidden bg-white rounded-lg p-2 shadow-md hover:bg-gray-50 transition-colors"
        aria-expanded={isOpen}
        aria-controls="dashboard-navigation"
        aria-label="Menüyü Aç"
      >
        <Menu className="text-2xl text-gray-700" />
      </button>}

      {/* Sidebar Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        } md:hidden`}
        onClick={closeMenu}
      />

      {/* Sidebar */}
      <aside
        id="dashboard-navigation"
        className={`dashboard-navigation fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } md:visible md:translate-x-0 md:static md:z-auto md:grid md:w-full md:max-w-none md:grid-cols-[minmax(0,1fr)_auto] overflow-y-auto`}
      >
        {/* Sidebar Header */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 md:px-8 xl:px-12">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <span className="text-xl font-bold tracking-tight text-white">
              {SITE_NAME}
            </span>
          </Link>
          {!isPending && session && (
            <div className="min-w-0">
              <span className="inline-flex items-center max-w-full px-3 py-1 bg-white/10 text-emerald-50 rounded-md text-xs font-medium truncate">
                {session.user.firstName} {session.user.lastName}
              </span>
            </div>
          )}
        </div>

        {/* Sidebar Navigation */}
        <nav className="dashboard-navigation-links px-3 py-3 md:col-span-2 md:row-start-2 md:flex md:flex-wrap md:items-center md:gap-1 md:px-8 xl:px-12">
          {isPending && (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-emerald-100 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!isPending && !isStudentNoConsultant && <>
            {menuItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`
                    flex min-h-11 items-center gap-2 rounded-md px-3 py-2 transition-colors
                    ${isActive
                      ? 'bg-emerald-100 text-emerald-950'
                      : 'text-emerald-50 hover:bg-white/10'
                    }
                  `}
                >
                  <item.icon className="size-4 shrink-0 text-current" />
                  <span className="text-sm font-medium">{item.label ?? (item.translationNs === "kassenbuch" ? tKassenbuch("title") : item.translationNs === "applications" ? tApplications("title") : t(`sidebar.${item.key}`))}</span>
                </Link>
              );
            })}
          </>}
          {!isPending && isStudentNoConsultant && (
            <div className="py-8 text-center text-sm text-emerald-50">
              Danışman atanması bekleniyor...
            </div>
          )}
        </nav>

        {/* Çıkış Butonu */}
        <div className="px-3 pb-3 md:col-start-2 md:row-start-1 md:self-center md:py-2 md:pr-8 xl:pr-12">
          <button
            data-dashboard-logout
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 min-h-11 rounded-md transition-colors w-full text-emerald-50 hover:bg-white/10"
          >
            <LogOut className="w-6" />
            <span className="text-sm font-medium">{t("sidebar.logout")}</span>
          </button>
        </div>

        {/* Sidebar Widget (Opsiyonel) - Sadece danışmanı olan öğrenciler görebilir */}
        {role === "student" && !isStudentNoConsultant && (
          <div className="border-t border-white/15 px-5 py-3 md:col-span-2 md:px-8 xl:px-12">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-sm font-semibold text-white">
                {t("quickTip")}
              </h3>
              <p className="text-sm text-emerald-50">
                {t("quickTipText")}
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

