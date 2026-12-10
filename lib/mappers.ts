import type { PreInterviewData } from "@/types/preInterview";

type ProfileLike = {
  nationality: string;
  currentEducationLevel: string;
  targetEducationLevel: string;
  countryOfResidence: string;
  hasGreenPassport?: boolean;
  passportNumberLast4?: string | null;
  passportNumberSet?: boolean;
  lastGraduatedEducationLevel?: string;
  currentSchool?: string;
  currentFieldOfStudy?: string;
  graduationYear?: number;
  gpa?: number;
  preferedStartDate?: string;
  financeSource?: string;
  budgetRange?: string;
  appliedVisaBefore?: boolean;
  currentlyInVisaProcess?: boolean;
  cityOfResidence?: string;
  additionalInfo?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  user?: { firstName: string; lastName: string; email: string; phone?: string; birthDate?: string };
  targetPrograms?: Array<{ country?: string; program?: string; [key: string]: unknown }>;
};

export function apiProfileToPreInterview(
  profile: ProfileLike,
  reverseMapEducation: (v: string) => string,
  reverseMapTargetEducation: (v: string) => string
): PreInterviewData {
  const firstName = profile.firstName ?? profile.user?.firstName ?? "";
  const lastName = profile.lastName ?? profile.user?.lastName ?? "";
  const email = profile.email ?? profile.user?.email ?? "";
  const targetCountry = profile.targetPrograms?.[0]?.country ?? "";

  return {
    firstName,
    lastName,
    email,
    phone: profile.user?.phone ?? "",
    birthDate: profile.user?.birthDate ? profile.user.birthDate.slice(0, 10) : "",
    nationality: profile.nationality ?? "",
    country: profile.countryOfResidence ?? "",
    city: profile.cityOfResidence ?? "",
    educationStatus: reverseMapEducation(profile.currentEducationLevel ?? ""),
    school: profile.currentSchool ?? "",
    department: profile.currentFieldOfStudy ?? "",
    graduationYear: profile.graduationYear?.toString() ?? "",
    gpa: typeof profile.gpa === "number" ? profile.gpa.toFixed(2) : (profile.gpa ?? ""),
    englishLevel: "",
    germanLevel: "",
    certificates: "",
    hasGreenPassport: profile.hasGreenPassport ?? false,
    passportNumber: "",
    passportNumberLast4: profile.passportNumberLast4 ?? undefined,
    passportNumberSet: profile.passportNumberSet ?? false,
    passportValidity: "",
    schengenEntry: false,
    schengen90DaysUsed: false,
    targetCountry,
    targetEducationType: reverseMapTargetEducation(profile.targetEducationLevel ?? ""),
    targetStartDate: profile.preferedStartDate?.slice(0, 7) ?? "",
    targetField: profile.targetPrograms?.[0]?.program ?? profile.currentFieldOfStudy ?? "",
    previousAbroadExperience: false,
    fundingSource: profile.financeSource ?? "",
    monthlyBudget: profile.budgetRange ?? "",
    previousVisaApplication: profile.appliedVisaBefore ?? false,
    visaRejectionReason: "",
    currentVisaProcess: profile.currentlyInVisaProcess ?? false,
    expectations: profile.additionalInfo ?? "",
    notes: "",
    consent: true,
  };
}
