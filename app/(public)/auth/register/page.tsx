import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSignupEnabled } from "@/lib/feature-flags";
import { getTranslations } from "@/i18n/server";
import { RegisterView } from "@/components/auth/RegisterView";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.register");
  return {
    title: `${t("title")} — ${SITE_NAME}`,
    description: t("subtitle"),
    alternates: { canonical: `${SITE_URL}/auth/register` },
  };
}

export default function RegisterPage() {
  // Registration switched off (demo): no form, back to the login page.
  if (!isSignupEnabled()) redirect("/auth/login");
  return <RegisterView />;
}
