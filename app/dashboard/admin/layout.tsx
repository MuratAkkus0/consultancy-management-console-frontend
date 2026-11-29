import { ProvideSections } from "@/i18n/ProvideSections";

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
      ]}
    >
      {children}
    </ProvideSections>
  );
}