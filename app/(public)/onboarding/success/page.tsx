"use client";

import { Check } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { resetSocket } from "@/hooks/useSocket";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/i18n/client";

export default function OnboardingSuccessPage() {
  const router = useRouter();
  const t = useTranslations("onboardingSuccess");

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Check className="w-10 h-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          {t("title")}
        </h1>
        <p className="text-gray-500 mb-8 leading-relaxed">
          {t("description")}
        </p>
        <button
          onClick={() => {
            resetSocket();
            signOut();
            router.push("/");
          }}
          className="px-6 py-2.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          {t("backHome")}
        </button>
      </div>
    </div>
  );
}
