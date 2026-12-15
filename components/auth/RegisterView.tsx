"use client";

import { useState, type FormEvent } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import { PageHeader } from "@/components/pageheader/page";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, Eye, EyeOff, UserPlus } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { TermsCheckboxText } from "./TermsCheckboxText";

export function RegisterView() {
  const t = useTranslations("auth.register");
  const tVal = useTranslations("auth.register.validation");
  const { locale } = useLocale();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const router = useRouter();

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const errors: Record<string, string> = {};
  if (touched.name) {
    if (!name.trim()) errors.name = tVal("nameRequired");
    else if (name.trim().length < 2) errors.name = tVal("nameMin");
  }
  if (touched.email) {
    if (!email.trim()) errors.email = tVal("emailRequired");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = tVal("emailInvalid");
  }
  if (touched.password) {
    if (!password) errors.password = tVal("passwordRequired");
    else if (password.length < 6) errors.password = tVal("passwordMin");
  }
  if (touched.confirmPassword) {
    if (!confirmPassword) errors.confirmPassword = tVal("confirmPasswordRequired");
    else if (confirmPassword !== password) errors.confirmPassword = tVal("passwordsDoNotMatch");
  }

  const isValid =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    password.length >= 6 &&
    confirmPassword === password &&
    agreeTerms;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    if (!isValid) return;

    setIsSubmitting(true);
    setError("");

    const parts = name.trim().split(" ");
    const { error } = await signUp.email({
      name,
      email,
      password,
      firstName: parts[0] || "",
      lastName: parts.slice(1).join(" ") || "",
      // The language the visitor sees now is the language of the verify e-mail.
      preferredLanguage: locale,
    });
    setIsSubmitting(false);

    if (error) {
      setError(error.message ?? error.statusText);
      return;
    }

    setSuccess(true);

    setTimeout(() => {
      router.push("/dashboard");
    }, 1200);
  }

  if (success) {
    return (
      <section className="bg-gradient-to-br from-primary-soft via-white to-primary-soft min-h-[60vh] flex items-center">
        <div className="container">
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <UserPlus className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {t("successMessage")}
            </h2>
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
            namespace="auth.register"
            badgeKey="title"
            titleKey="title"
            subtitleKey="subtitle"
            iconName="UserPlus"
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
                htmlFor="reg-name"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("nameLabel")}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                  placeholder={t("namePlaceholder")}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${
                    errors.name ? "border-red-300 focus:ring-red-500" : "border-gray-200 focus:ring-primary"
                  } text-sm outline-none focus:ring-2 transition-shadow`}
                />
              </div>
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">{errors.name}</p>
              )}
            </div>

            <div className="mb-5">
              <label
                htmlFor="reg-email"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reg-email"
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
                htmlFor="reg-password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("passwordLabel")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reg-password"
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

            <div className="mb-5">
              <label
                htmlFor="reg-confirm-password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                {t("confirmPasswordLabel")}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="reg-confirm-password"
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

            <div className="mb-6">
              <label className="flex items-start gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span>
                  <TermsCheckboxText locale={locale} />
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold py-2.5 rounded-xl hover:from-primary-dark hover:to-brand-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              {isSubmitting ? t("submittingButton") : t("submitButton")}
            </button>

            <p className="text-center text-sm text-gray-500 mt-6">
              {t("hasAccount")}{" "}
              <Link
                href="/auth/login"
                className="text-primary-dark hover:text-brand-700 font-medium"
              >
                {t("loginLink")}
              </Link>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
