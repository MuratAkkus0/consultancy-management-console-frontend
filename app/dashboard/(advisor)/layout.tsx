import { ProvideSections } from "@/i18n/ProvideSections";

export default function AdvisorLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProvideSections
      sections={[
        "advisorAppointmentsPage",
        "advisorStudentsPage",
        "advisorStudentDetailPage",
        "onboarding",
      ]}
    >
      {children}
    </ProvideSections>
  );
}