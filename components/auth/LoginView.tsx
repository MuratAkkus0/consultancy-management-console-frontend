"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "@/i18n/client";
import { PageHeader } from "@/components/pageheader/page";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { isLocale } from "@/i18n/config";
import { setLocaleAction } from "@/i18n/actions";
import { isSignupEnabled } from "@/lib/feature-flags";

export function LoginView() {
  const t = useTranslations("auth.login");
  const tVal = useTranslations("auth.login.validation");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [touched, setTouched] = useState({ email: false, password: false });

  const errors: Record<string, string> = {};
  if (touched.email) {
    if (!email.trim()) errors.email = tVal("emailRequired");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = tVal("emailInvalid");
  }
  if (touched.password) {
    if (!password) errors.password = tVal("passwordRequired");
    else if (password.length < 6) errors.password = tVal("passwordMin");
  }

  const isValid = email.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && password.length >= 6;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!isValid) return;

    setIsSubmitting(true);
    setError("");

    const { data, error } = await signIn.email({ email, password });
    setIsSubmitting(false);

    if (error) {
      setError(error.message ?? error.statusText);
      return;
    }

    // Restore the language saved on the account: a new device has no cookie yet.
    const savedLanguage = (data?.user as { preferredLanguage?: unknown } | undefined)
      ?.preferredLanguage;
    if (isLocale(savedLanguage)) {
      try {
        await setLocaleAction(savedLanguage);
      } catch {
        // The cookie is a convenience; never block the login on it.
      }
    }

    const role = data?.user?.role as string | undefined;
    const redirectMap: Record<string, string> = {
      admin: "/dashboard/admin",
      consultant: "/dashboard/danisman",
    };
    window.location.href = (role ? redirectMap[role] : undefined) ?? "/dashboard";
  }

  return (
    <section className="bg-gradient-to-br from-primary-soft via-white to-primary-soft min-h-[calc(100vh-80px)] flex items-center">
      <div className="container">
        <div className="auth-form-layout">
          <PageHeader
            namespace="auth.login"
            badgeKey="title"
            titleKey="title"
            subtitleKey="subtitle"
            iconName="LogIn"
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
                htmlFor="login-email"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                  placeholder={t("emailPlaceholder")}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.email ? "border-red-300 focus:ring-red-500" : "border-gray-200 focus:ring-primary"
                  } text-sm outline-none focus:ring-2 transition-shadow`}
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email}</p>
              )}
            </div>

            <div className="mb-5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("passwordLabel")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="login-password"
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

            <div className="flex items-center justify-between mb-6">
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                {t("rememberMe")}
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-sm text-primary-dark hover:text-brand-700 font-medium"
              >
                {t("forgotPassword")}
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold py-2.5 rounded-xl hover:from-primary-dark hover:to-brand-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {isSubmitting ? t("submittingButton") : t("submitButton")}
            </button>

            {isSignupEnabled() && (
              <p className="text-center text-sm text-gray-500 mt-6">
                {t("noAccount")}{" "}
                <Link
                  href="/auth/register"
                  className="text-primary-dark hover:text-brand-700 font-medium"
                >
                  {t("registerLink")}
                </Link>
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
