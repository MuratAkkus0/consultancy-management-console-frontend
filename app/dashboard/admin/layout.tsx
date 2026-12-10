import { ProvideSections } from "@/i18n/ProvideSections";
import StorageStateBanner from "@/components/dashboard/admin/StorageStateBanner";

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
      ]}
    >
      <StorageStateBanner />
      {children}
    </ProvideSections>
  );
}