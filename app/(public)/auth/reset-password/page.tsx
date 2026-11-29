import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { ResetPasswordView } from "@/components/auth/ResetPasswordView";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.resetPassword");
  return {
    title: `${t("title")} — ${SITE_NAME}`,
    description: t("subtitle"),
    alternates: { canonical: `${SITE_URL}/auth/reset-password` },
  };
}

export default function ResetPasswordPage() {
  return <ResetPasswordView />;
}
