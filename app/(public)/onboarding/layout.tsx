import type { Metadata } from "next";
import { ProvideSections } from "@/i18n/ProvideSections";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ProvideSections sections={["onboarding", "onboardingSuccess"]}>{children}</ProvideSections>;
}
