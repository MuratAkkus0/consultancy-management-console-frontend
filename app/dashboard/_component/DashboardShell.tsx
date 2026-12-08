'use client';

import { useTranslations } from "@/i18n/client";
import DashboardNavProvider, { useDashboardNav } from "./DashboardNav";
import DashboardSidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";

function Shell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("dashboard");
  const { collapsed } = useDashboardNav();
  return (
    <div className="dashboard-shell min-h-screen" data-collapsed={collapsed}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-[--radius-control] focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-elevated"
      >
        {t("sidebar.skipToContent")}
      </a>
      <DashboardSidebar />
      <div className="flex min-w-0 flex-col">
        <DashboardHeader />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          <div className="dashboard-content mx-auto max-w-[90rem] p-4 md:p-6 xl:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardNavProvider>
      <Shell>{children}</Shell>
    </DashboardNavProvider>
  );
}
