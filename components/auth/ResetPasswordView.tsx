"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "@/i18n/client";
import { PageHeader } from "@/components/pageheader/page";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, KeyRound, ArrowLeft } from "lucide-react";
import { resetPassword } from "@/lib/auth-client";

export function ResetPasswordView() {
  const t = useTranslations("auth.resetPassword");
  const tVal = useTranslations("auth.resetPassword.validation");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [touched, setTouched] = useState({ password: false, confirmPassword: false });

  const errors: Record<string, string> = {};
  if (touched.password) {
    if (!password) errors.password = tVal("passwordRequired");
    else if (password.length < 6) errors.password = tVal("passwordMin");
  }
  if (touched.confirmPassword) {
    if (!confirmPassword) errors.confirmPassword = tVal("confirmPasswordRequired");
    else if (confirmPassword !== password) errors.confirmPassword = tVal("passwordsDoNotMatch");
  }

  const isValid = password.length >= 6 && confirmPassword === password;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ password: true, confirmPassword: true });
    if (!isValid) return;

    setIsSubmitting(true);
    setError("");

    const { error } = await resetPassword({ newPassword: password, token });
    setIsSubmitting(false);

    if (error) {
      setError(error.message ?? error.statusText ?? "");
      return;
    }

    setSuccess(true);
  }

  if (success) {
    return (
      <section className="bg-gradient-to-br from-primary-soft via-white to-primary-soft min-h-[60vh] flex items-center">
        <div className="container">
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <KeyRound className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">{t("successTitle")}</h2>
            <p className="text-gray-500 mb-6">{t("successText")}</p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold px-6 py-2.5 rounded-xl hover:from-primary-dark hover:to-brand-700 transition-all shadow-md"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("backToLogin")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-gradient-to-br from-primary-soft via-white to-primary-soft min-h-[calc(100vh-80px)] flex items-center">
      <div className="container">
        <div className="max-w-md mx-auto">
          <PageHeader
            namespace="auth.resetPassword"
            badgeKey="title"
            titleKey="title"
            subtitleKey="subtitle"
            iconName="KeyRound"
          />

          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100"
            noValidate
          >
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                {error}
              </div>
            )}

            <div className="mb-5">
              <label
                htmlFor="reset-password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("passwordLabel")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                  placeholder={t("passwordPlaceholder")}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border ${
                    errors.password ? "border-red-300 focus:ring-red-500" : "border-gray-200 focus:ring-primary"
                  } text-sm outline-none focus:ring-2 transition-shadow`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password}</p>
              )}
            </div>

            <div className="mb-6">
              <label
                htmlFor="reset-confirm-password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("confirmPasswordLabel")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, confirmPassword: true }))}
                  placeholder={t("confirmPasswordPlaceholder")}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border ${
                    errors.confirmPassword ? "border-red-300 focus:ring-red-500" : "border-gray-200 focus:ring-primary"
                  } text-sm outline-none focus:ring-2 transition-shadow`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold py-2.5 rounded-xl hover:from-primary-dark hover:to-brand-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )}
              {isSubmitting ? t("submittingButton") : t("submitButton")}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
