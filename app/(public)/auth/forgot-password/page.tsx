import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { ForgotPasswordView } from "@/components/auth/ForgotPasswordView";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.forgotPassword");
  return {
    title: `${t("title")} — ${SITE_NAME}`,
    description: t("subtitle"),
    alternates: { canonical: `${SITE_URL}/auth/forgot-password` },
  };
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
