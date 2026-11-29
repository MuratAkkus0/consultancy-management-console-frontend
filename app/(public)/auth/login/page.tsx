import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { LoginView } from "@/components/auth/LoginView";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return {
    title: `${t("title")} — ${SITE_NAME}`,
    description: t("subtitle"),
    alternates: { canonical: `${SITE_URL}/auth/login` },
  };
}

export default function LoginPage() {
  return <LoginView />;
}
