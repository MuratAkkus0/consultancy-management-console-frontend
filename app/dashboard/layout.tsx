import Sidebar from './_component/Sidebar';
import DashboardGuard from '@/components/dashboard/DashboardGuard';
import './../globals.css'
import type { Metadata } from "next";
import { LocaleSectionsProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/loader";
import { getLocale } from "@/i18n/server";
import { DEFAULT_LOCALE } from "@/i18n/config";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const DASHBOARD_SECTIONS = [
  "dashboard",
  "kassenbuch",
  "applications",
  "overviewPage",
  "applicationPage",
  "documentPage",
  "appointmentPage",
  "paymentPage",
  "coursePage",
  "profilePage",
  "advisorOverviewPage",
] as const;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const sections = await getDictionary(locale, DASHBOARD_SECTIONS);
  const fallbackSections =
    locale === DEFAULT_LOCALE
      ? null
      : await getDictionary(DEFAULT_LOCALE, DASHBOARD_SECTIONS);

  return (
    <LocaleSectionsProvider
      sections={sections}
      fallbackSections={fallbackSections}
    >
      <div className="dashboard-shell min-h-screen">
        <Sidebar />
        <main className="min-w-0">
          <div className="dashboard-content mx-auto max-w-[100rem] p-4 pt-16 md:px-8 md:pt-8 xl:px-12">
            <DashboardGuard>
              {children}
            </DashboardGuard>
          </div>
        </main>
      </div>
    </LocaleSectionsProvider>
  );
}
