import type { Metadata } from "next";
import { ProvideSections } from "@/i18n/ProvideSections";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ProvideSections sections={["auth"]}><div className="auth-shell">{children}</div></ProvideSections>;
}
