"use client";

import Link from "next/link";

const TERMS: Record<string, { prefix: string; terms: string; middle: string; privacy: string; suffix: string }> = {
  tr: {
    prefix: "",
    terms: "Kullanım Koşulları",
    middle: " ve ",
    privacy: "Gizlilik Politikası",
    suffix: "nı kabul ediyorum",
  },
  de: {
    prefix: "Ich akzeptiere die ",
    terms: "Nutzungsbedingungen",
    middle: " und ",
    privacy: "Datenschutzerklärung",
    suffix: "",
  },
  en: {
    prefix: "I agree to the ",
    terms: "Terms and Conditions",
    middle: " and ",
    privacy: "Privacy Policy",
    suffix: "",
  },
};

export function TermsCheckboxText({ locale }: { locale?: string }) {
  const t = TERMS[locale ?? "tr"] ?? TERMS.tr;

  return (
    <>
      {t.prefix}
      <Link href="/agb" target="_blank" className="text-primary-dark hover:text-brand-700 underline">
        {t.terms}
      </Link>
      {t.middle}
      <Link href="/datenschutz" target="_blank" className="text-primary-dark hover:text-brand-700 underline">
        {t.privacy}
      </Link>
      {t.suffix}
    </>
  );
}
