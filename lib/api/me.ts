import { apiFetch } from "./client";

export interface TargetProgram {
  country?: string;
  program?: string;
  intakeTerm?: string;
  university?: string;
  degreeLevel?: string;
}

export interface EducationItem {
  institution?: string;
  degree?: string;
  field?: string;
  startDate?: string;
  endDate?: string;
  gpa?: number;
  description?: string;
}

export interface ExperienceItem {
  company?: string;
  position?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface SkillItem {
  name?: string;
  level?: number;
}

export interface CertificateItem {
  name?: string;
  issuer?: string;
  date?: string;
  url?: string;
}

export interface ReferenceItem {
  name?: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
}

export interface UpdateMeBody {
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    image?: string;
    birthDate?: string;
    birthPlace?: string;
    gender?: string;
    preferredLanguage?: "tr" | "en" | "de";
    timezone?: string;
  };
  studentProfile?: {
    nationality?: string;
    currentEducationLevel?: string;
    currentSchool?: string;
    currentFieldOfStudy?: string;
    graduationYear?: number;
    gpa?: number;
    lastGraduatedEducationLevel?: string;
    countryOfResidence?: string;
    cityOfResidence?: string;
    hasGreenPassport?: boolean;
    // Write-only: the API answers with passportNumberLast4 / passportNumberSet.
    passportNumber?: string;
    additionalInfo?: string;
    targetPrograms?: TargetProgram[];
    targetEducationLevel?: string;
    preferedStartDate?: string;
    financeSource?: string;
    budgetRange?: string;
    appliedVisaBefore?: boolean;
    currentlyInVisaProcess?: boolean;
    maritalStatus?: string;
    driversLicense?: string;
    linkedin?: string;
    github?: string;
    portfolio?: string;
    educations?: EducationItem[];
    experiences?: ExperienceItem[];
    skills?: SkillItem[];
    certificates?: CertificateItem[];
    references?: ReferenceItem[];
  };
}

export interface MeResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  firstName: string;
  lastName: string;
  role: "student" | "consultant" | "admin";
  phone?: string;
  birthDate?: string;
  birthPlace?: string;
  gender?: "male" | "female" | "prefer_not_to_say";
  image?: string | null;
  preferredLanguage?: string;
  timezone?: string | null;
  status: "active" | "inactive" | "suspended";
  createdAt: string;
  updatedAt: string;
  studentProfile?: {
    id: string;
    userId: string;
    nationality?: string;
    currentEducationLevel?: string;
    targetEducationLevel?: string;
    countryOfResidence?: string;
    cityOfResidence?: string;
    hasGreenPassport?: boolean;
    passportNumberLast4?: string | null;
    passportNumberSet?: boolean;
    lastGraduatedEducationLevel?: string | null;
    currentSchool?: string | null;
    currentFieldOfStudy?: string | null;
    graduationYear?: number | null;
    gpa?: number | null;
    preferedStartDate?: string | null;
    financeSource?: string | null;
    budgetRange?: string | null;
    appliedVisaBefore?: boolean | null;
    currentlyInVisaProcess?: boolean | null;
    passportValidity?: string | null;
    schengenEntry?: string | null;
    lastSchengenEntryDate?: string | null;
    schengen90DaysUsed?: string | null;
    previousAbroadExperience?: string | null;
    visaRejectionReason?: string | null;
    additionalInfo?: string | null;
    isDataProcessingAccepted?: boolean;
    targetPrograms?: TargetProgram[] | null;
    maritalStatus?: string | null;
    driversLicense?: string | null;
    linkedin?: string | null;
    github?: string | null;
    portfolio?: string | null;
    educations?: EducationItem[] | null;
    experiences?: ExperienceItem[] | null;
    skills?: SkillItem[] | null;
    certificates?: CertificateItem[] | null;
    references?: ReferenceItem[] | null;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
  };
  consultantProfile?: {
    id: string;
    userId: string;
    [key: string]: unknown;
  } | null;
  adminProfile?: unknown | null;
  /** Site content access (AKK-322): always true for admins. */
  canManageContent?: boolean;
}

export async function getMe(): Promise<MeResponse> {
  return apiFetch<MeResponse>("/api/v1/me");
}

export async function updateMe(data: UpdateMeBody): Promise<MeResponse> {
  return apiFetch<MeResponse>("/api/v1/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export interface MyConsultantResponse {
  id: string;
  createdAt: string;
  consultant?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export async function getMyConsultant(): Promise<MyConsultantResponse | null> {
  return apiFetch<MyConsultantResponse | null>("/api/v1/me/consultant");
}
