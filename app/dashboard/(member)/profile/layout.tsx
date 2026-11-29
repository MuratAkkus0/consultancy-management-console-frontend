import { ProvideSections } from "@/i18n/ProvideSections";

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProvideSections sections={["onboarding"]}>{children}</ProvideSections>;
}
