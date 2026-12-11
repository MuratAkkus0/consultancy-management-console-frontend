import { ProvideSections } from "@/i18n/ProvideSections";
import StorageStateBanner from "@/components/dashboard/admin/StorageStateBanner";
import RetentionNotice from "@/components/dashboard/admin/RetentionNotice";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProvideSections
      sections={[
        "adminOverviewPage",
        "adminPaymentsPage",
        "adminStudentsPage",
        "adminAdvisorsPage",
        "adminStorageBanner",
        "adminRetention",
      ]}
    >
      <StorageStateBanner />
      <RetentionNotice />
      {children}
    </ProvideSections>
  );
}