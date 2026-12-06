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
      if (window.innerWidth > 768 && isOpen) {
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
        className={`fixed top-0 left-0 min-h-screen w-72 bg-white border-r border-gray-200 z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 md:static md:z-auto overflow-y-auto`}
      >
        {/* Sidebar Header */}
        <div className="p-3 border-b border-gray-200">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <span className="px-2 text-2xl font-black tracking-tight text-primary-dark">
              {SITE_NAME}
            </span>
          </Link>
          {!isPending && session && (
            <div className="mt-2 px-1">
              <span className="inline-flex items-center max-w-full px-3 py-1 bg-primary-soft text-brand-700 rounded-full text-xs font-medium truncate">
                {session.user.firstName} {session.user.lastName}
              </span>
            </div>
          )}
        </div>

        {/* Sidebar Navigation */}
        <nav className="p-4">
          {isPending && (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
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
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 mb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
                    ${isActive 
                      ? 'bg-primary-soft text-primary'
                      : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                    }
                  `}
                >
                  <item.icon className="w-6 text-current" />
                  <span className="text-sm font-medium">{item.label ?? (item.translationNs === "kassenbuch" ? tKassenbuch("title") : item.translationNs === "applications" ? tApplications("title") : t(`sidebar.${item.key}`))}</span>
                </Link>
              );
            })}
          </>}
          {!isPending && isStudentNoConsultant && (
            <div className="py-8 text-center text-sm text-gray-400">
              Danışman atanması bekleniyor...
            </div>
          )}
        </nav>

        {/* Çıkış Butonu */}
        <div className="mt-auto border-t border-gray-200 p-4">
          <button
            data-dashboard-logout
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 w-full text-red-500 hover:bg-red-50"
          >
            <LogOut className="w-6" />
            <span className="text-sm font-medium">{t("sidebar.logout")}</span>
          </button>
        </div>

        {/* Sidebar Widget (Opsiyonel) - Sadece danışmanı olan öğrenciler görebilir */}
        {role === "student" && !isStudentNoConsultant && (
          <div className="sticky top-8 p-6 mt-8 border-t border-gray-100">
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold mb-3 pb-2 border-b-2 border-primary-light">
                {t("quickTip")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("quickTipText")}
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

