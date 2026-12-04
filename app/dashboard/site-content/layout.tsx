import { ProvideSections } from "@/i18n/ProvideSections";
import SiteContentGuard from "@/components/site-content/admin/SiteContentGuard";
import SiteContentNav from "@/components/site-content/admin/SiteContentNav";

// "Site content" area (AKK-322): admins and consultants with canManageContent.
// The guard answers everyone else with a 403 page, also on direct URLs.
export default function SiteContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProvideSections sections={["siteContent"]}>
      <SiteContentGuard>
        <div className="space-y-6">
          <SiteContentNav />
          {children}
        </div>
      </SiteContentGuard>
    </ProvideSections>
  );
}
