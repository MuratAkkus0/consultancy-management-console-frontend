"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "@/i18n/client";
import { PageHeader } from "@/components/pageheader/page";
import Link from "next/link";
import { Mail, Send, ArrowLeft } from "lucide-react";
import { requestPasswordReset } from "@/lib/auth-client";

export function ForgotPasswordView() {
  const t = useTranslations("auth.forgotPassword");
  const tVal = useTranslations("auth.forgotPassword.validation");

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [touched, setTouched] = useState(false);

  const emailError =
    touched
      ? !email.trim()
        ? tVal("emailRequired")
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? tVal("emailInvalid")
          : ""
      : "";

  const isValid = email.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;

    setIsSubmitting(true);
    setError("");

    // `redirectTo` is where the emailed link lands once the token is validated;
    // without it the backend falls back to its own default origin.
    const { error } = await requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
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
              <Send className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">{t("successTitle")}</h2>
            <p className="text-gray-500 mb-6">{t("successText")}</p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-primary-dark hover:text-brand-700 font-medium"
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
        <div className="auth-form-layout">
          <PageHeader
            namespace="auth.forgotPassword"
            badgeKey="title"
            titleKey="title"
            subtitleKey="subtitle"
            iconName="Lock"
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

            <div className="mb-6">
              <label
                htmlFor="forgot-email"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder={t("emailPlaceholder")}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    emailError ? "border-red-300 focus:ring-red-500" : "border-gray-200 focus:ring-primary"
                  } text-sm outline-none focus:ring-2 transition-shadow`}
                />
              </div>
              {emailError && (
                <p className="text-red-500 text-xs mt-1">{emailError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold py-2.5 rounded-xl hover:from-primary-dark hover:to-brand-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md mb-4"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isSubmitting ? t("submittingButton") : t("submitButton")}
            </button>

            <div className="text-center">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-dark"
              >
                <ArrowLeft className="w-3 h-3" />
                {t("backToLogin")}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
