import { apiFetch } from "./client";
import type { PreInterviewData } from "@/types/preInterview";
import type { Locale } from "@/i18n/config";
import { buildPrivacyNoticeAck } from "@/lib/privacy-notice";

const EDUCATION_MAP: Record<string, string> = {
  lise_ogrencisi: "high_school",
  lise_mezunu: "high_school",
  universite_ogrencisi: "bachelor",
  universite_mezunu: "bachelor",
  yuksek_lisans: "master",
};

const TARGET_EDUCATION_MAP: Record<string, string> = {
  dil_egitimi: "associate",
  lisans: "bachelor",
  yuksek_lisans: "master",
  kolej_foundation: "associate",
  berufskolleg_ausbildung: "apprentice",
  sommer_winter_school: "secondary",
  almanca_kursu_a1_a2: "secondary",
  almanca_kursu_b1_b2: "associate",
};

const LAST_GRADUATED_MAP: Record<string, string> = {
  lise_ogrencisi: "",
  lise_mezunu: "high_school",
  universite_ogrencisi: "",
  universite_mezunu: "bachelor",
  yuksek_lisans: "master",
};

function mapEducationStatus(status: string): string {
  return EDUCATION_MAP[status] ?? status;
}

function mapTargetEducation(type: string): string {
  return TARGET_EDUCATION_MAP[type] ?? type;
}

function mapLastGraduated(status: string): string | undefined {
  return LAST_GRADUATED_MAP[status] || undefined;
}

export interface OnboardingResponse {
  id: string;
  userId: string;
}

function compactProfile(profile: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(profile).filter(
      ([, value]) =>
        value !== undefined &&
        value !== "" &&
        !(Array.isArray(value) && value.length === 0)
    )
  );
}

export function buildStudentProfile(data: PreInterviewData) {
  return {
    nationality: data.nationality || undefined,
    currentEducationLevel: mapEducationStatus(data.educationStatus) || undefined,
    targetEducationLevel: mapTargetEducation(data.targetEducationType) || undefined,
    countryOfResidence: data.country || data.nationality || undefined,
    hasGreenPassport: data.hasGreenPassport || undefined,
    passportNumber: data.passportNumber || undefined,
    lastGraduatedEducationLevel: mapLastGraduated(data.educationStatus) || undefined,
    currentSchool: data.school || undefined,
    currentFieldOfStudy: data.department || undefined,
    graduationYear: data.graduationYear ? parseInt(data.graduationYear, 10) : undefined,
    gpa: data.gpa ? parseFloat(data.gpa.replace(",", ".")) : undefined,
    preferedStartDate: data.targetStartDate ? `${data.targetStartDate}-01` : undefined,
    financeSource: data.fundingSource || undefined,
    budgetRange: data.monthlyBudget || undefined,
    appliedVisaBefore: data.previousVisaApplication || undefined,
    currentlyInVisaProcess: data.currentVisaProcess || undefined,
    cityOfResidence: data.city || undefined,
    additionalInfo:
      [data.expectations, data.notes].filter(Boolean).join("\n") || undefined,
    targetPrograms:
      data.targetCountry || data.targetField
        ? [
            {
              country: data.targetCountry || "DE",
              university: "",
              program: data.targetField || "",
              degreeLevel: mapTargetEducation(data.targetEducationType),
              intakeTerm: data.targetStartDate || "",
            },
          ]
        : [],
  };
}

export async function submitOnboarding(
  data: PreInterviewData,
  locale: Locale,
): Promise<OnboardingResponse> {
  const profile = buildStudentProfile(data);
  const body = {
    ...profile,
    nationality: profile.nationality || "TR",
    countryOfResidence: profile.countryOfResidence || "TR",
    isDataProcessingAccepted: data.consent === true,
    // Recorded by the backend as one user_consents row (AKK-541).
    privacyNotice: buildPrivacyNoticeAck(locale),
  };

  return apiFetch<OnboardingResponse>("/api/v1/onboarding", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateOnboarding(data: PreInterviewData): Promise<void> {
  const studentProfile = compactProfile(buildStudentProfile(data));
  await apiFetch("/api/v1/me", {
    method: "PATCH",
    body: JSON.stringify({ studentProfile }),
  });
}
