import { ProvideSections } from "@/i18n/ProvideSections";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <ProvideSections sections={["onboardingSuccess"]}>{children}</ProvideSections>;
}
