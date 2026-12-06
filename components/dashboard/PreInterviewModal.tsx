"use client";

import { useState, useEffect, useCallback } from "react";
import { useLocale, useTranslations } from "@/i18n/client";
import { useRouter } from "next/navigation";
import { X, AlertCircle, Check, LogOut } from "lucide-react";
import type { PreInterviewData } from "@/types/preInterview";
import { defaultPreInterview } from "@/types/preInterview";
import { signOut } from "@/lib/auth-client";
import { resetSocket } from "@/hooks/useSocket";
import {
  getPreInterviewFromBackend,
  submitPreInterviewToAdmin,
} from "@/lib/preInterviewStore";
import { getFormErrorSummary } from "@/lib/formErrors";
import { ORGANIZATION, ORG_PRIVACY_URL } from "@/lib/site-config";
import { parseAckText } from "@/lib/privacy-notice";

// API field (onboarding body, or /me's studentProfile/user) → onboarding.fields label key.
const API_FIELD_LABEL_KEYS: Record<string, string> = {
  firstName: "firstName",
  lastName: "lastName",
  birthDate: "birthDate",
  phone: "phone",
  email: "email",
  nationality: "nationality",
  countryOfResidence: "country",
  cityOfResidence: "city",
  currentEducationLevel: "educationStatus",
  currentSchool: "school",
  currentFieldOfStudy: "department",
  graduationYear: "graduationYear",
  gpa: "gpa",
  hasGreenPassport: "hasGreenPassport",
  passportValidity: "passportValidity",
  schengenEntry: "schengenEntry",
  schengen90DaysUsed: "schengen90DaysUsed",
  targetCountries: "targetCountry",
  targetEducationLevel: "targetEducationType",
  preferedStartDate: "targetStartDate",
  targetPrograms: "targetField",
  previousAbroadExperience: "previousAbroadExperience",
  financeSource: "fundingSource",
  budgetRange: "monthlyBudget",
  appliedVisaBefore: "previousVisaApplication",
  visaRejectionReason: "visaRejectionReason",
  currentlyInVisaProcess: "currentVisaProcess",
  additionalInfo: "notes",
  isDataProcessingAccepted: "privacyNoticeAckLabel",
  privacyNotice: "privacyNoticeAckLabel",
};

interface Props {
  open: boolean;
  onClose: () => void;
  required?: boolean;
}

const EDUCATION_OPTIONS = [
  "lise_ogrencisi",
  "lise_mezunu",
  "universite_ogrencisi",
  "universite_mezunu",
  "yuksek_lisans",
];

const TARGET_EDUCATION_OPTIONS = [
  "lisans",
  "yuksek_lisans",
  "berufskolleg_ausbildung",
  "almanca_kursu_a1_a2",
  "almanca_kursu_b1_b2",
];

const FUNDING_OPTIONS = [
  "aile_destegi",
  "kredi",
  "burs",
  "sponsorluk",
];

export default function PreInterviewModal({ open, onClose, required = false }: Props) {
  const t = useTranslations("onboarding");
  const { locale } = useLocale();
  const tCommon = useTranslations("general.common");
  const tf = useTranslations("formErrors");

  const apiFieldLabels = () => {
    const labels: Record<string, string> = {};
    for (const [field, key] of Object.entries(API_FIELD_LABEL_KEYS)) {
      const label = t(`fields.${key}`);
      labels[field] = label;
      labels[`studentProfile.${field}`] = label;
      labels[`user.${field}`] = label;
    }
    return labels;
  };
  const router = useRouter();

  const [data, setData] = useState<PreInterviewData>(defaultPreInterview);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getPreInterviewFromBackend()
      .then((saved) => {
        if (!cancelled && saved) setData(saved);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  const update = useCallback(
    <K extends keyof PreInterviewData>(key: K, value: PreInterviewData[K]) => {
      setData((prev) => ({ ...prev, [key]: value }));
      setFieldErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    []
  );

  const steps = [
    { key: "personal" as const, title: t("steps.personal") },
    { key: "education" as const, title: t("steps.education") },
    { key: "passport" as const, title: t("steps.passport") },
    { key: "target" as const, title: t("steps.target") },
    { key: "financeVisa" as const, title: t("steps.financeVisa") },
    { key: "additional" as const, title: t("steps.additional") },
    { key: "review" as const, title: t("steps.review") },
  ];

  function validateStep(idx: number): boolean {
    setError("");
    setFieldErrors({});
    switch (idx) {
      case 0:
        if (
          !data.firstName.trim() ||
          !data.lastName.trim() ||
          !data.email.trim() ||
          !data.phone.trim() ||
          !data.birthDate ||
          !data.nationality.trim()
        ) {
          setError(t("errors.requiredFields"));
          return false;
        }
        return true;
      case 1:
        {
          const fieldErr: Record<string, string> = {};
          if (!data.educationStatus) {
            setError(t("errors.requiredFields"));
            return false;
          }
          if (data.graduationYear.trim()) {
            const year = Number(data.graduationYear.trim());
            if (!/^\d{4}$/.test(data.graduationYear.trim()) || year < 1950 || year > 2100) {
              fieldErr.graduationYear = "Enter a valid graduation year (e.g. 2024).";
            }
          }
          if (data.gpa.trim()) {
            const gpa = Number(data.gpa.trim().replace(",", "."));
            if (Number.isNaN(gpa) || gpa < 0 || gpa > 4) {
              fieldErr.gpa = "GPA must be a number between 0 and 4.";
            }
          }
          if (Object.keys(fieldErr).length > 0) {
            setFieldErrors(fieldErr);
            return false;
          }
        }
        return true;
      case 2: return true;
      case 3:
        if (!data.targetCountry.trim() || !data.targetEducationType) {
          setError(t("errors.requiredFields"));
          return false;
        }
        return true;
      case 4: return true;
      case 5:
        if (!data.consent) {
          setError(t("errors.privacyNoticeAckRequired"));
          return false;
        }
        return true;
      default: return true;
    }
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function handleBack() {
    setError("");
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit() {
    if (!validateStep(step)) return;
    setSubmitting(true);
    setError("");

    try {
      await submitPreInterviewToAdmin(data, locale);
      setSuccess(true);
      setTimeout(() => {
        router.push("/onboarding/success");
      }, 1500);
    } catch (e: unknown) {
      console.error("[onboarding submit error]", e);
      // The form is a wizard and the request is sent from the last step, so
      // API field errors are listed by label in the summary.
      setError(getFormErrorSummary(e, { t: tf, fallback: t("errors.submitFailed"), labels: apiFieldLabels() }));
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    resetSocket();
    signOut();
    window.location.href = "/";
  }

  if (!open) return null;

  const progressPct = Math.round(((step + 1) / steps.length) * 100);

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 overflow-y-auto py-8">
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 my-auto">
        {!success && !required && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        {required && (
          <button
            onClick={handleLogout}
            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-red-500 transition-colors inline-flex items-center gap-1.5 text-sm"
          >
            <LogOut className="w-4 h-4" />
            Çıkış
          </button>
        )}

        {success ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {t("success.title")}
            </h3>
            <p className="text-gray-500">{t("success.description")}</p>
          </div>
        ) : (
          <>
            <div className="p-6 pb-0">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                  {t("title")}
                </h2>
                <p className="text-sm text-gray-500 mt-1">{t("subtitle")}</p>
              </div>

              <div className="flex items-center gap-3 mb-2">
                {steps.map((s, i) => (
                  <div key={s.key} className="flex items-center gap-1">
                    <div
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${
                        i <= step ? "bg-primary" : "bg-gray-200"
                      }`}
                    />
                    {i < steps.length - 1 && (
                      <div
                        className={`w-6 h-0.5 transition-colors ${
                          i < step ? "bg-primary" : "bg-gray-200"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="w-full bg-gray-100 rounded-full h-1.5 mb-6">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}
            </div>

            <div className="px-6 py-4 max-h-[55vh] overflow-y-auto">
              <fieldset className="space-y-5">
                <legend className="text-base font-bold text-gray-700 mb-4">
                  {steps[step].title}
                </legend>

                {/* STEP 0 — Personal */}
                {step === 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label={t("fields.firstName")}
                      value={data.firstName}
                      onChange={(v) => update("firstName", v)}
                      required
                    />
                    <Input
                      label={t("fields.lastName")}
                      value={data.lastName}
                      onChange={(v) => update("lastName", v)}
                      required
                    />
                    <Input
                      label={t("fields.birthDate")}
                      type="date"
                      value={data.birthDate}
                      onChange={(v) => update("birthDate", v)}
                      required
                    />
                    <Input
                      label={t("fields.nationality")}
                      value={data.nationality}
                      onChange={(v) => update("nationality", v)}
                      required
                    />
                    <Input
                      label={t("fields.phone")}
                      type="tel"
                      value={data.phone}
                      onChange={(v) => update("phone", v)}
                      required
                    />
                    <Input
                      label={t("fields.email")}
                      type="email"
                      value={data.email}
                      onChange={(v) => update("email", v)}
                      required
                    />
                    <Input
                      label={t("fields.country")}
                      value={data.country}
                      onChange={(v) => update("country", v)}
                    />
                    <Input
                      label={t("fields.city")}
                      value={data.city}
                      onChange={(v) => update("city", v)}
                    />
                  </div>
                )}

                {/* STEP 1 — Education */}
                {step === 1 && (
                  <div className="space-y-4">
                    <RadioGroup
                      label={t("fields.educationStatus")}
                      options={EDUCATION_OPTIONS}
                      value={data.educationStatus}
                      onChange={(v) => update("educationStatus", v)}
                      labels={EDUCATION_OPTIONS.map((o) =>
                        t(`educationOptions.${o}`)
                      )}
                      required
                    />
                    <Input
                      label={t("fields.school")}
                      value={data.school}
                      onChange={(v) => update("school", v)}
                    />
                    <Input
                      label={t("fields.department")}
                      value={data.department}
                      onChange={(v) => update("department", v)}
                    />
                    <Input
                      label={t("fields.graduationYear")}
                      type="text"
                      value={data.graduationYear}
                      onChange={(v) => update("graduationYear", v)}
                      error={fieldErrors.graduationYear}
                    />
                    <Input
                      label={t("fields.gpa")}
                      value={data.gpa}
                      onChange={(v) => update("gpa", v)}
                      error={fieldErrors.gpa}
                    />
                  </div>
                )}

                {/* STEP 2 — Passport */}
                {step === 2 && (
                  <div className="space-y-4">
                    <YesNoRadio
                      label={t("fields.hasGreenPassport")}
                      value={data.hasGreenPassport}
                      onChange={(v) => update("hasGreenPassport", v)}
                      yesLabel={tCommon("yes")}
                      noLabel={tCommon("no")}
                    />
                    {data.hasGreenPassport && (
                      <div className="pl-4 border-l-2 border-brand-200 space-y-4">
                        <Input
                          label="Pasaport Numarası"
                          value={data.passportNumber}
                          onChange={(v) => update("passportNumber", v)}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 3 — Target */}
                {step === 3 && (
                  <div className="space-y-4">
                    <Input
                      label={t("fields.targetCountry")}
                      value={data.targetCountry}
                      onChange={(v) => update("targetCountry", v)}
                      required
                    />
                    <RadioGroup
                      label={t("fields.targetEducationType")}
                      options={TARGET_EDUCATION_OPTIONS}
                      value={data.targetEducationType}
                      onChange={(v) => update("targetEducationType", v)}
                      labels={TARGET_EDUCATION_OPTIONS.map((o) =>
                        t(`targetEducationOptions.${o}`)
                      )}
                      required
                    />
                    <Input
                      label={t("fields.targetStartDate")}
                      type="month"
                      value={data.targetStartDate}
                      onChange={(v) => update("targetStartDate", v)}
                    />
                    <Input
                      label={t("fields.targetField")}
                      value={data.targetField}
                      onChange={(v) => update("targetField", v)}
                    />
                  </div>
                )}

                {/* STEP 4 — Finance & Visa */}
                {step === 4 && (
                  <div className="space-y-4">
                    <RadioGroup
                      label={t("fields.fundingSource")}
                      options={FUNDING_OPTIONS}
                      value={data.fundingSource}
                      onChange={(v) => update("fundingSource", v)}
                      labels={FUNDING_OPTIONS.map((o) =>
                        t(`fundingOptions.${o}`)
                      )}
                    />
                    <Input
                      label={t("fields.monthlyBudget")}
                      value={data.monthlyBudget}
                      onChange={(v) => update("monthlyBudget", v)}
                    />
                    <hr className="border-gray-100" />
                    <YesNoRadio
                      label={t("fields.previousVisaApplication")}
                      value={data.previousVisaApplication}
                      onChange={(v) => update("previousVisaApplication", v)}
                      yesLabel={tCommon("yes")}
                      noLabel={tCommon("no")}
                    />
                    <YesNoRadio
                      label={t("fields.currentVisaProcess")}
                      value={data.currentVisaProcess}
                      onChange={(v) => update("currentVisaProcess", v)}
                      yesLabel={tCommon("yes")}
                      noLabel={tCommon("no")}
                    />
                  </div>
                )}

                {/* STEP 5 — Additional */}
                {step === 5 && (
                  <div className="space-y-4">
                    <Textarea
                      label={t("fields.expectations")}
                      value={data.expectations}
                      onChange={(v) => update("expectations", v)}
                    />
                    <Textarea
                      label={t("fields.notes")}
                      value={data.notes}
                      onChange={(v) => update("notes", v)}
                    />
                    <label className="flex items-start gap-3 text-sm text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={data.consent}
                        onChange={(e) => update("consent", e.target.checked)}
                        className="mt-0.5 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <PrivacyNoticeAckText
                        template={t("fields.privacyNoticeAck")}
                        org={ORGANIZATION.name}
                        url={ORG_PRIVACY_URL}
                      />
                    </label>
                  </div>
                )}

                {/* STEP 6 — Review */}
                {step === 6 && (
                  <div className="space-y-3 text-sm">
                    <ReviewRow label={t("fields.firstName")} value={data.firstName} />
                    <ReviewRow label={t("fields.lastName")} value={data.lastName} />
                    <ReviewRow label={t("fields.email")} value={data.email} />
                    <ReviewRow label={t("fields.phone")} value={data.phone} />
                    <ReviewRow label={t("fields.birthDate")} value={data.birthDate} />
                    <ReviewRow label={t("fields.nationality")} value={data.nationality} />
                    <ReviewRow label={t("fields.targetCountry")} value={data.targetCountry} />
                    <ReviewRow
                      label={t("fields.targetEducationType")}
                      value={
                        data.targetEducationType
                          ? t(`targetEducationOptions.${data.targetEducationType}`)
                          : "-"
                      }
                    />
                    <ReviewRow
                      label={t("fields.privacyNoticeAckLabel")}
                      value={data.consent ? tCommon("yes") : tCommon("no")}
                    />
                  </div>
                )}
              </fieldset>
            </div>

            <div className="p-6 pt-0 flex justify-between gap-3 border-t border-gray-100 mt-4">
              <div>
                {step > 0 && (
                  <button
                    onClick={handleBack}
                    className="px-5 py-2.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    {tCommon("back")}
                  </button>
                )}
              </div>
              {step < steps.length - 1 ? (
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-dark transition-colors"
                >
                  {tCommon("next")}
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2"
                >
                  {submitting && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  {submitting ? t("submitting") : t("submit")}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Reusable form helpers ─── */

function Input({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2 border rounded-lg text-sm outline-none transition-all ${
          error
            ? "border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-100"
            : "border-gray-200 focus:border-brand-400 focus:ring-2 focus:ring-primary"
        }`}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-primary transition-all"
      />
    </div>
  );
}

function RadioGroup({
  label,
  options,
  value,
  onChange,
  labels,
  required,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  labels: string[];
  required?: boolean;
}) {
  return (
    <div>
      <p className="block text-sm font-medium text-gray-700 mb-2">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
              value === opt
                ? "bg-primary text-white border-primary"
                : "bg-white text-gray-600 border-gray-200 hover:border-brand-300"
            }`}
          >
            {labels[i]}
          </button>
        ))}
      </div>
    </div>
  );
}

function YesNoRadio({
  label,
  value,
  onChange,
  yesLabel = "Evet",
  noLabel = "Hayır",
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}) {
  return (
    <div>
      <p className="block text-sm font-medium text-gray-700 mb-2">{label}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`px-4 py-1.5 text-sm rounded-lg border transition-colors ${
            value === true
              ? "bg-green-500 text-white border-green-500"
              : "bg-white text-gray-600 border-gray-200 hover:border-green-300"
          }`}
        >
          {yesLabel}
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`px-4 py-1.5 text-sm rounded-lg border transition-colors ${
            value === false
              ? "bg-red-500 text-white border-red-500"
              : "bg-white text-gray-600 border-gray-200 hover:border-red-300"
          }`}
        >
          {noLabel}
        </button>
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-gray-50 pb-2">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 text-right max-w-[60%]">
        {value || "-"}
      </span>
    </div>
  );
}

/**
 * The intake acknowledgement sentence with the organisation's name and a link
 * to its own privacy notice (AKK-541). Without a configured URL the text is
 * shown unlinked; the deploy workflow prevents that in production.
 */
export function PrivacyNoticeAckText({
  template,
  org,
  url,
}: {
  template: string;
  org: string;
  url: string;
}) {
  return (
    <span>
      {parseAckText(template, org).map((part, i) =>
        part.kind === "link" && url ? (
          <a
            key={i}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            {part.text}
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  );
}
