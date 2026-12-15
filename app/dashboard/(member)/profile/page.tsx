"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useLocale, useTranslations } from "@/i18n/client";
import { isLocale } from "@/i18n/config";
import {
  Plus,
  Trash2,
  Check,
  Camera,
  X,
  User,
} from "lucide-react";
import type { PersonalInfo, Education, Experience, Language, Skill, Certificate, Reference, TabType } from "./_components/types";
import {
  getMe,
  updateMe,
  type MeResponse,
  type UpdateMeBody,
  type TargetProgram,
  type EducationItem,
  type ExperienceItem,
  type SkillItem,
  type CertificateItem,
  type ReferenceItem,
} from "@/lib/api/me";
import { getLanguages, type LanguageOption } from "@/lib/api/languages";
import { ApiError, type ApiFieldError } from "@/lib/api/client";
import { getFormErrorSummary, localizeFieldError } from "@/lib/formErrors";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import PushNotificationSetup from "@/components/dashboard/PushNotificationSetup";
import PassportNumber from "@/components/dashboard/PassportNumber";
import { useSession } from "@/lib/auth-client";

const emptyPersonalInfo: PersonalInfo = {
  firstName: "", lastName: "", email: "", phone: "", address: "",
  birthDate: "", birthPlace: "", nationality: "", maritalStatus: "",
  driversLicense: "", linkedin: "", github: "", portfolio: "", summary: "",
  gender: "", preferredLanguage: "",
};

function mapMeToPersonalInfo(me: MeResponse): PersonalInfo {
  const sp = me.studentProfile;
  const address = [sp?.cityOfResidence, sp?.countryOfResidence].filter(Boolean).join(", ");
  return {
    firstName: me.firstName || "",
    lastName: me.lastName || "",
    email: me.email || "",
    phone: me.phone || "",
    address,
    birthDate: me.birthDate ? me.birthDate.split("T")[0] : "",
    birthPlace: me.birthPlace || "",
    nationality: sp?.nationality || "",
    maritalStatus: sp?.maritalStatus || "",
    driversLicense: sp?.driversLicense || "",
    linkedin: sp?.linkedin || "",
    github: sp?.github || "",
    portfolio: sp?.portfolio || "",
    summary: sp?.additionalInfo || "",
    profilePhoto: me.image || undefined,
    gender: me.gender || "",
    preferredLanguage: isLocale(me.preferredLanguage) ? me.preferredLanguage : "",
  };
}

function compressImage(file: File, maxDimension = 400, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("Canvas context not available")); return; }
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = URL.createObjectURL(file);
  });
}

function mapMeToEducations(me: MeResponse): Education[] {
  const sp = me.studentProfile;
  if (Array.isArray(sp?.educations)) {
    return sp.educations.map((e, i) => ({
      id: `edu-${i}`,
      institution: e.institution || "",
      degree: e.degree || "",
      field: e.field || "",
      startDate: e.startDate || "",
      endDate: e.endDate || "",
      gpa: e.gpa != null ? String(e.gpa) : "",
      description: e.description || "",
    }));
  }
  if (!sp?.currentSchool && !sp?.currentFieldOfStudy) return [];
  return [{
    id: "1",
    institution: sp?.currentSchool || "",
    degree: sp?.currentEducationLevel || "",
    field: sp?.currentFieldOfStudy || "",
    startDate: "",
    endDate: sp?.graduationYear ? String(sp.graduationYear) : "",
    gpa: sp?.gpa != null ? String(sp.gpa) : "",
    description: "",
  }];
}

function mapMeToExperiences(me: MeResponse): Experience[] {
  const sp = me.studentProfile;
  if (!Array.isArray(sp?.experiences)) return [];
  return sp.experiences.map((e, i) => ({
    id: `exp-${i}`,
    company: e.company || "",
    position: e.position || "",
    location: e.location || "",
    startDate: e.startDate || "",
    endDate: e.endDate || "",
    current: e.current ?? false,
    description: e.description || "",
  }));
}

function mapMeToSkills(me: MeResponse): Skill[] {
  const sp = me.studentProfile;
  if (!Array.isArray(sp?.skills)) return [];
  return sp.skills
    .filter((s) => !s.name?.startsWith("lang:"))
    .map((s, i) => ({
      id: `skill-${i}`,
      name: s.name || "",
      level: s.level ?? 3,
    }));
}

function mapMeToLanguages(me: MeResponse): Language[] {
  const sp = me.studentProfile;
  if (!Array.isArray(sp?.skills)) return [];
  return sp.skills
    .filter((s) => s.name?.startsWith("lang:"))
    .map((s, i) => {
      const [, name, rest] = (s.name || "").split(":");
      const [level, certificate, score] = (rest || "").split("|");
      return {
        id: `lang-${i}`,
        name: name || "",
        level: level || "",
        certificate: certificate || "",
        score: score || "",
      };
    })
    .filter((l) => l.name);
}

function mapMeToCertificates(me: MeResponse): Certificate[] {
  const sp = me.studentProfile;
  if (!Array.isArray(sp?.certificates)) return [];
  return sp.certificates.map((c, i) => ({
    id: `cert-${i}`,
    name: c.name || "",
    issuer: c.issuer || "",
    date: c.date || "",
    url: c.url || "",
  }));
}

function mapMeToReferences(me: MeResponse): Reference[] {
  const sp = me.studentProfile;
  if (!Array.isArray(sp?.references)) return [];
  return sp.references.map((r, i) => ({
    id: `ref-${i}`,
    name: r.name || "",
    title: r.title || "",
    company: r.company || "",
    email: r.email || "",
    phone: r.phone || "",
  }));
}

function cefrToLevel(level: string): number {
  const match = /^([A-C])(\d)/.exec((level || "").trim());
  if (!match) return 3;
  const tier = match[1].toUpperCase();
  const num = parseInt(match[2], 10);
  if (tier === "A") return Math.min(Math.max(num, 1), 2);
  if (tier === "B") return num === 1 ? 3 : 4;
  return 5;
}

interface ValidationIssue {
  code?: string;
  message?: string;
  path?: (string | number)[];
  expected?: string;
  values?: unknown[];
  received?: unknown;
  validation?: string;
}

type TranslateFn = (key: string) => string;

const ISSUE_TABS: Record<string, TabType> = {
  educations: "education",
  experiences: "experience",
  skills: "skills",
  certificates: "certificates",
  references: "references",
  targetPrograms: "visa",
};

const VISA_FLAT_FIELDS = new Set([
  "targetEducationLevel", "preferedStartDate", "financeSource", "budgetRange",
  "appliedVisaBefore", "currentlyInVisaProcess", "passportNumber",
  "hasGreenPassport", "passportValidity", "schengenEntry",
  "lastSchengenEntryDate", "schengen90DaysUsed", "previousAbroadExperience",
  "visaRejectionReason", "countryOfResidence", "cityOfResidence",
]);

const DASHBOARD_FIELD_KEYS: Record<string, string> = {
  degree: "fields.degree",
  institution: "fields.school",
  field: "fields.department",
  startDate: "fields.startDate",
  endDate: "fields.endDate",
  gpa: "fields.gpa",
  description: "fields.description",
  company: "fields.company",
  position: "fields.position",
  location: "fields.location",
  issuer: "fields.issuingOrganization",
  title: "fields.title",
  email: "fields.email",
  phone: "fields.phone",
  nationality: "fields.nationality",
  firstName: "fields.firstName",
  lastName: "fields.lastName",
  birthDate: "fields.birthDate",
  birthPlace: "fields.birthPlace",
  maritalStatus: "fields.maritalStatus",
  driversLicense: "fields.driversLicense",
  linkedin: "fields.linkedin",
  github: "fields.github",
  gender: "fields.gender",
  preferredLanguage: "fields.preferredLanguage",
};

const PROFILE_PAGE_FIELD_KEYS: Record<string, string> = {
  date: "fields.date",
  url: "fields.url",
  targetEducationLevel: "fields.targetEducationLevel",
  currentEducationLevel: "fields.currentEducationLevel",
  countryOfResidence: "fields.countryOfResidence",
  cityOfResidence: "fields.cityOfResidence",
  passportNumber: "fields.passportNumber",
  portfolio: "fields.portfolio",
  current: "fields.current",
};

function issueFieldLabel(
  field: string,
  section: string | undefined,
  t: TranslateFn,
  tp: TranslateFn
): string {
  if (field === "name") {
    if (section === "certificates") return t("fields.certificateName");
    if (section === "skills") return t("fields.skillName");
    if (section === "references") return t("fields.referenceName");
    return field;
  }
  const dashKey = DASHBOARD_FIELD_KEYS[field];
  if (dashKey) return t(dashKey);
  const ppKey = PROFILE_PAGE_FIELD_KEYS[field];
  if (ppKey) return tp(ppKey);
  return field;
}

function formatValidationIssues(
  issues: unknown[],
  t: TranslateFn,
  tp: TranslateFn,
  fieldErrors: ApiFieldError[] = [],
  tf?: TranslateFn
): { messages: string[]; tab?: TabType } {
  const messages: string[] = [];
  let tab: TabType | undefined;
  // The backend's per-field rule (same path, joined with dots) tells what is
  // wrong more precisely than the raw zod issue.
  const byField = new Map<string, ApiFieldError>();
  for (const fe of fieldErrors) if (!byField.has(fe.field)) byField.set(fe.field, fe);
  // Newer responses may carry only `errors`; rebuild issue paths from them.
  const source: unknown[] =
    issues.length > 0
      ? issues
      : fieldErrors.map((fe) => ({
          path: fe.field ? fe.field.split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [],
          message: fe.message,
        }));

  for (const raw of source) {
    if (!raw || typeof raw !== "object") continue;
    const issue = raw as ValidationIssue;
    const path = Array.isArray(issue.path) ? issue.path : [];
    const [top, section, index, ...rest] = path;
    const sectionName = typeof section === "string" ? section : undefined;
    const entryIndex = typeof index === "number" ? index : undefined;
    const field = typeof rest[0] === "string" ? rest[0] : rest[0] ?? sectionName;

    const resolvedTab = sectionName ? ISSUE_TABS[sectionName] : undefined;
    if (!tab && resolvedTab) tab = resolvedTab;
    if (!tab && top === "user") tab = "personal";
    if (!tab && sectionName && VISA_FLAT_FIELDS.has(field as string)) tab = "visa";
    if (!tab && sectionName) tab = ISSUE_TABS[sectionName] ?? "personal";

    const label = issueFieldLabel(field as string, sectionName, t, tp);
    const fe = byField.get(path.join("."));
    let message: string;
    if (fe?.rule === "required") {
      message = tp("validation.fieldRequired").replace("{field}", label);
    } else if (fe?.rule === "invalid_url") {
      message = tp("validation.invalidUrl").replace("{field}", label);
    } else if (fe?.rule === "invalid_option") {
      message = tp("validation.invalidValue").replace("{field}", label);
    } else if (fe) {
      message = `${label}: ${localizeFieldError(fe, tf)}`;
    } else if (
      issue.code === "invalid_url" ||
      (issue.code === "invalid_string" && issue.validation === "url")
    ) {
      message = tp("validation.invalidUrl").replace("{field}", label);
    } else if (issue.code === "invalid_value" || Array.isArray(issue.values)) {
      message = tp("validation.invalidValue").replace("{field}", label);
    } else if (issue.expected || issue.received === undefined) {
      message = tp("validation.fieldRequired").replace("{field}", label);
    } else if (typeof issue.message === "string") {
      message = issue.message;
    } else {
      message = tp("validation.fieldRequired").replace("{field}", label);
    }

    const sectionLabel = sectionName
      ? sectionName === "user"
        ? t("sections.personalInfo")
        : sectionName === "educations"
          ? t("tabs.education")
          : sectionName === "experiences"
            ? t("tabs.experience")
            : sectionName === "skills"
              ? t("sections.skills")
              : sectionName === "certificates"
                ? t("tabs.certificates")
                : sectionName === "references"
                  ? t("tabs.references")
                  : sectionName === "targetPrograms"
                    ? tp("sections.targetPrograms")
                    : VISA_FLAT_FIELDS.has(field as string)
                      ? tp("sections.visa")
                      : tp("sections.personal")
      : undefined;

    if (sectionLabel && entryIndex !== undefined) {
      const entryLabel = tp("validation.entryNumber").replace(
        "{number}",
        String(entryIndex + 1)
      );
      messages.push(`${sectionLabel} (${entryLabel}): ${message}`);
    } else if (sectionLabel) {
      messages.push(`${sectionLabel}: ${message}`);
    } else {
      messages.push(message);
    }
  }

  return { messages, tab };
}

interface VisaInfo {
  targetEducationLevel: string;
  preferedStartDate: string;
  financeSource: string;
  budgetRange: string;
  hasGreenPassport: boolean;
  passportNumber: string; // new value typed by the user; empty = keep the stored one
  passportNumberLast4: string;
  passportNumberSet: boolean;
  appliedVisaBefore: boolean;
  currentlyInVisaProcess: boolean;
  targetPrograms: TargetProgram[];
  passportValidity: string;
  schengenEntry: string;
  lastSchengenEntryDate: string;
  schengen90DaysUsed: string;
  previousAbroadExperience: string;
  visaRejectionReason: string;
}

const emptyVisaInfo: VisaInfo = {
  targetEducationLevel: "", preferedStartDate: "", financeSource: "", budgetRange: "",
  hasGreenPassport: false, passportNumber: "", passportNumberLast4: "", passportNumberSet: false, appliedVisaBefore: false, currentlyInVisaProcess: false,
  targetPrograms: [], passportValidity: "", schengenEntry: "", lastSchengenEntryDate: "",
  schengen90DaysUsed: "", previousAbroadExperience: "", visaRejectionReason: "",
};

function mapMeToVisaInfo(me: MeResponse): VisaInfo {
  const sp = me.studentProfile;
  return {
    targetEducationLevel: sp?.targetEducationLevel || "",
    preferedStartDate: sp?.preferedStartDate ? sp.preferedStartDate.split("T")[0] : "",
    financeSource: sp?.financeSource || "",
    budgetRange: sp?.budgetRange || "",
    hasGreenPassport: sp?.hasGreenPassport ?? false,
    passportNumber: "",
    passportNumberLast4: sp?.passportNumberLast4 || "",
    passportNumberSet: sp?.passportNumberSet ?? false,
    appliedVisaBefore: sp?.appliedVisaBefore ?? false,
    currentlyInVisaProcess: sp?.currentlyInVisaProcess ?? false,
    targetPrograms: Array.isArray(sp?.targetPrograms) ? sp.targetPrograms : [],
    passportValidity: sp?.passportValidity || "",
    schengenEntry: sp?.schengenEntry || "",
    lastSchengenEntryDate: sp?.lastSchengenEntryDate ? sp.lastSchengenEntryDate.split("T")[0] : "",
    schengen90DaysUsed: sp?.schengen90DaysUsed || "",
    previousAbroadExperience: sp?.previousAbroadExperience || "",
    visaRejectionReason: sp?.visaRejectionReason || "",
  };
}

interface AccountInfo {
  emailVerified: boolean;
  status: string;
  createdAt: string;
  timezone: string;
  lastGraduatedEducationLevel: string;
  isDataProcessingAccepted: boolean;
}

const emptyAccountInfo: AccountInfo = {
  emailVerified: false, status: "", createdAt: "", timezone: "",
  lastGraduatedEducationLevel: "", isDataProcessingAccepted: false,
};

function mapMeToAccountInfo(me: MeResponse): AccountInfo {
  const sp = me.studentProfile;
  return {
    emailVerified: me.emailVerified ?? false,
    status: me.status || "",
    createdAt: me.createdAt || "",
    timezone: me.timezone || "",
    lastGraduatedEducationLevel: sp?.lastGraduatedEducationLevel || "",
    isDataProcessingAccepted: sp?.isDataProcessingAccepted ?? false,
  };
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const { locale, setLocale } = useLocale();
  const unsavedCopy = {
    tr: { label: "Kaydedilmemiş değişiklikler", confirm: "Profilde kaydedilmemiş değişiklikler var. Sayfadan ayrılmak istiyor musunuz?" },
    de: { label: "Ungespeicherte Änderungen", confirm: "Im Profil gibt es ungespeicherte Änderungen. Möchten Sie die Seite verlassen?" },
    en: { label: "Unsaved changes", confirm: "You have unsaved profile changes. Do you want to leave this page?" },
  }[locale];
  const [activeTab, setActiveTab] = useState<TabType>("personal");
  const [loaded, setLoaded] = useState(false);
  const [role, setRole] = useState<string>("student");
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>(emptyPersonalInfo);
  const [visaInfo, setVisaInfo] = useState<VisaInfo>(emptyVisaInfo);
  const [accountInfo, setAccountInfo] = useState<AccountInfo>(emptyAccountInfo);
  const [educations, setEducations] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [references, setReferences] = useState<Reference[]>([]);
  const [languageOptions, setLanguageOptions] = useState<LanguageOption[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErrors, setSaveErrors] = useState<string[] | null>(null);
  const savedDraft = useRef<string | null>(null);
  const leaveApproved = useRef(false);
  const currentDraft = useMemo(
    () => ({ personalInfo, visaInfo, educations, experiences, languages, skills, certificates, references }),
    [personalInfo, visaInfo, educations, experiences, languages, skills, certificates, references],
  );
  const currentDraftSnapshot = useMemo(() => JSON.stringify(currentDraft), [currentDraft]);
  const hasUnsavedChanges = loaded && savedDraft.current !== null &&
    currentDraftSnapshot !== savedDraft.current;

  useEffect(() => {
    if (loaded && savedDraft.current === null) savedDraft.current = currentDraftSnapshot;
  }, [loaded, currentDraftSnapshot]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    if (!window.history.state?.__profileUnsavedGuard) {
      window.history.pushState({ ...window.history.state, __profileUnsavedGuard: true }, "", window.location.href);
    }

    const confirmLeave = () => {
      if (!window.confirm(unsavedCopy.confirm)) return false;
      leaveApproved.current = true;
      return true;
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest<HTMLAnchorElement>("a[href]");
      const logout = target?.closest("[data-dashboard-logout]");
      if (!link && !logout) return;
      if (link) {
        if (link.target && link.target !== "_self") return;
        const url = new URL(link.href);
        if (url.href === window.location.href) return;
      }
      if (!confirmLeave()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (leaveApproved.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onPopState = () => {
      if (confirmLeave()) {
        window.removeEventListener("popstate", onPopState);
        window.history.back();
      } else {
        window.history.pushState({ ...window.history.state, __profileUnsavedGuard: true }, "", window.location.href);
      }
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
    };
  }, [hasUnsavedChanges, unsavedCopy.confirm]);

  useEffect(() => {
    getMe()
      .then((me) => {
        setRole(me.role);
        setPersonalInfo(mapMeToPersonalInfo(me));
        setAccountInfo(mapMeToAccountInfo(me));
        if (me.role === "student") {
          setEducations(mapMeToEducations(me));
          setExperiences(mapMeToExperiences(me));
          setSkills(mapMeToSkills(me));
          setCertificates(mapMeToCertificates(me));
          setReferences(mapMeToReferences(me));
          setLanguages(mapMeToLanguages(me));
          setVisaInfo(mapMeToVisaInfo(me));
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    getLanguages()
      .then((langs) => setLanguageOptions(langs))
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveErrors(null);
    setSaveSuccess(false);

    const filledEducations =
      role === "student"
        ? educations.filter(
            (e) =>
              e.institution.trim() ||
              e.degree.trim() ||
              e.field.trim() ||
              e.startDate ||
              e.endDate ||
              e.description.trim()
          )
        : [];

    const requiredField = (label: string) =>
      tp("validation.fieldRequired").replace("{field}", label);

    const linkField = (label: string) =>
      tp("validation.invalidUrl").replace("{field}", label);

    const isValidUrl = (v: string) => /^https?:\/\/.+\..+/.test(v.trim());

    const validationIssues: { tab: TabType; message: string }[] = [];
    if (!personalInfo.firstName.trim()) {
      validationIssues.push({ tab: "personal", message: requiredField(t("fields.firstName")) });
    }
    if (!personalInfo.lastName.trim()) {
      validationIssues.push({ tab: "personal", message: requiredField(t("fields.lastName")) });
    }
    if (personalInfo.linkedin && !isValidUrl(personalInfo.linkedin)) {
      validationIssues.push({ tab: "personal", message: linkField(t("fields.linkedin")) });
    }
    if (personalInfo.github && !isValidUrl(personalInfo.github)) {
      validationIssues.push({ tab: "personal", message: linkField(t("fields.github")) });
    }
    if (role === "student") {
      if (!personalInfo.nationality.trim()) {
        validationIssues.push({ tab: "personal", message: requiredField(t("fields.nationality")) });
      }
      if (!personalInfo.address.trim()) {
        validationIssues.push({ tab: "personal", message: requiredField(t("fields.address")) });
      }
      if (!visaInfo.targetEducationLevel.trim()) {
        validationIssues.push({ tab: "visa", message: requiredField(tp("fields.targetEducationLevel")) });
      }
      if (filledEducations.some((e) => !e.degree.trim())) {
        validationIssues.push({ tab: "education", message: requiredField(t("fields.degree")) });
      }
    }

    if (validationIssues.length > 0) {
      setSaveErrors(validationIssues.map((i) => i.message));
      setActiveTab(validationIssues[0].tab);
      setSaving(false);
      return;
    }

    try {
      const body: UpdateMeBody = {
        user: {
          firstName: personalInfo.firstName || undefined,
          lastName: personalInfo.lastName || undefined,
          email: personalInfo.email || undefined,
          phone: personalInfo.phone,
          birthDate: personalInfo.birthDate
            ? new Date(personalInfo.birthDate).toISOString()
            : undefined,
          birthPlace: personalInfo.birthPlace || undefined,
          image: personalInfo.profilePhoto || undefined,
          gender: personalInfo.gender || undefined,
          preferredLanguage: isLocale(personalInfo.preferredLanguage) ? personalInfo.preferredLanguage : undefined,
        },
      };

      if (role === "student") {
        body.studentProfile = {
          nationality: personalInfo.nationality || undefined,
          cityOfResidence: personalInfo.address?.split(",")[0]?.trim() || undefined,
          countryOfResidence: personalInfo.address?.split(",").slice(-1)[0]?.trim() || undefined,
          additionalInfo: personalInfo.summary || undefined,
          maritalStatus: personalInfo.maritalStatus || undefined,
          driversLicense: personalInfo.driversLicense || undefined,
          linkedin: personalInfo.linkedin,
          github: personalInfo.github,
          portfolio: personalInfo.portfolio || undefined,
          educations: filledEducations.map((e): EducationItem => ({
            institution: e.institution || undefined,
            degree: e.degree || undefined,
            field: e.field || undefined,
            startDate: e.startDate || undefined,
            endDate: e.endDate || undefined,
            gpa: e.gpa ? parseFloat(e.gpa) || undefined : undefined,
            description: e.description || undefined,
          })),
          experiences: experiences.map((e): ExperienceItem => ({
            company: e.company || undefined,
            position: e.position || undefined,
            location: e.location || undefined,
            startDate: e.startDate || undefined,
            endDate: e.current ? undefined : e.endDate || undefined,
            current: e.current,
            description: e.description || undefined,
          })),
          skills: [
            ...languages.map((l): SkillItem => ({
              name: `lang:${l.name.trim()}:${l.level}|${l.certificate || ""}|${l.score || ""}`,
              level: cefrToLevel(l.level),
            })),
            ...skills.map((s): SkillItem => ({
              name: s.name.trim(),
              level: s.level,
            })),
          ].filter((s) => s.name && s.name !== "lang:"),
          certificates: certificates.map((c): CertificateItem => ({
            name: c.name || undefined,
            issuer: c.issuer || undefined,
            date: c.date || undefined,
            url: c.url || undefined,
          })),
          references: references.map((r): ReferenceItem => ({
            name: r.name || undefined,
            title: r.title || undefined,
            company: r.company || undefined,
            email: r.email || undefined,
            phone: r.phone || undefined,
          })),
        };

        if (filledEducations.length > 0) {
          const first = filledEducations[0];
          body.studentProfile = {
            ...body.studentProfile,
            currentSchool: first.institution || undefined,
            currentFieldOfStudy: first.field || undefined,
            graduationYear: first.endDate ? parseInt(first.endDate, 10) || undefined : undefined,
            gpa: first.gpa ? parseFloat(first.gpa) || undefined : undefined,
            currentEducationLevel: first.degree || undefined,
          };
        }

        body.studentProfile = {
          ...body.studentProfile,
          hasGreenPassport: visaInfo.hasGreenPassport,
          // Only sent when the user typed a new number; the stored one is never echoed back.
          passportNumber: visaInfo.passportNumber.trim() || undefined,
          targetPrograms: visaInfo.targetPrograms,
          targetEducationLevel: visaInfo.targetEducationLevel || undefined,
          preferedStartDate: visaInfo.preferedStartDate || undefined,
          financeSource: visaInfo.financeSource || undefined,
          budgetRange: visaInfo.budgetRange || undefined,
          appliedVisaBefore: visaInfo.appliedVisaBefore,
          currentlyInVisaProcess: visaInfo.currentlyInVisaProcess,
        };
      }

      await updateMe(body);
      // The interface follows the saved language right away.
      const chosen = body.user?.preferredLanguage;
      if (chosen && chosen !== locale) setLocale(chosen);
      savedDraft.current = currentDraftSnapshot;
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const issues = err instanceof ApiError && Array.isArray(err.issues) ? err.issues : [];
      const fieldErrors = err instanceof ApiError ? err.fieldErrors ?? [] : [];
      const formatted =
        issues.length > 0 || fieldErrors.length > 0
          ? formatValidationIssues(issues, t, tp, fieldErrors, tf)
          : undefined;
      if (formatted && formatted.messages.length > 0) {
        setSaveErrors(formatted.messages);
        if (formatted.tab) setActiveTab(formatted.tab);
      } else if (err instanceof ApiError) {
        // Never the bare "Validation failed": the helper turns it into a
        // readable sentence.
        setSaveErrors([getFormErrorSummary(err, { t: tf, fallback: tp("validation.saveFailed") })]);
      } else {
        setSaveErrors([tp("validation.saveFailed")]);
      }
    } finally {
      setSaving(false);
    }
  };

  const t = useTranslations("profilePage");
  const tp = t;
  const tOnb = useTranslations("onboarding");
  const tGeneral = useTranslations("general");
  const tf = useTranslations("formErrors");

  const statusLabels: Record<string, string> = {
    active: t("status.active"),
    inactive: t("status.inactive"),
    suspended: t("status.suspended"),
  };

  const TARGET_EDUCATION_LEVEL_OPTIONS: { value: string; labelKey: string }[] = [
    { value: "secondary", labelKey: "almanca_kursu_a1_a2" },
    { value: "associate", labelKey: "almanca_kursu_b1_b2" },
    { value: "apprentice", labelKey: "berufskolleg_ausbildung" },
    { value: "bachelor", labelKey: "lisans" },
    { value: "master", labelKey: "yuksek_lisans" },
  ];

  const tabs = [
    { key: "personal", label: t("tabs.personal") },
    { key: "visa", label: t("sections.visa") },
    { key: "education", label: t("tabs.education") },
    { key: "experience", label: t("tabs.experience") },
    { key: "languages", label: t("tabs.languages") },
    { key: "skills", label: t("tabs.skills") },
    { key: "certificates", label: t("tabs.certificates") },
    { key: "references", label: t("tabs.references") },
  ];

  return (
    <div className="space-y-6">
      <PageTitle
        namespace="profilePage"
        helpKey="memberProfile"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && <span className="text-xs font-medium text-amber-700">{unsavedCopy.label}</span>}
            <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
          >
            {saving ? t("buttons.saving") : t("buttons.save")}
          </button>
          </div>
        }
      />

      {session?.user?.id && <PushNotificationSetup mode="settings" userId={session.user.id} />}

      {saveSuccess && (
        <div className="bg-green-50 text-green-700 p-3 rounded-xl flex items-center gap-2 animate-fade-in">
          <Check className="w-4 h-4" />
          {t("validation.saveSuccess")}
        </div>
      )}

      {saveErrors && saveErrors.length > 0 && (
        <div className="bg-red-50 text-red-700 p-3 rounded-xl flex items-start gap-2">
          <X className="w-4 h-4 shrink-0 mt-0.5" />
          <ul className="space-y-1 list-disc pl-5">
            {saveErrors.map((m, i) => (
              <li key={i} className="text-sm">{m}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-b border-gray-200">
        <nav className="flex gap-6 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as TabType)}
                className={`whitespace-nowrap pb-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? "border-primary text-primary-dark"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        {activeTab === "personal" && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-gray-900">{t("sections.personalInfo")}</h2>

            <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
              <label className="block text-sm font-medium text-gray-700 mb-3">{t("biometricPhoto.label")}</label>
              <div className="flex items-center gap-5">
                <div className="relative group">
                  {personalInfo.profilePhoto ? (
                    <>
                      <img
                        src={personalInfo.profilePhoto}
                        alt={t("biometricPhoto.label")}
                        className="w-28 h-36 object-cover rounded-xl border-2 border-gray-200"
                      />
                      <button
                        onClick={() => setPersonalInfo({ ...personalInfo, profilePhoto: undefined })}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-28 h-36 bg-white border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-brand-400 transition-colors">
                      <User className="w-10 h-10 text-gray-300 mb-1" />
                      <span className="text-xs text-gray-400">{t("biometricPhoto.noPhoto")}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 20 * 1024 * 1024) {
                            alert(t("biometricPhoto.sizeError"));
                            return;
                          }
                          try {
                            const compressed = await compressImage(file);
                            setPersonalInfo({ ...personalInfo, profilePhoto: compressed });
                          } catch {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              setPersonalInfo({ ...personalInfo, profilePhoto: ev.target?.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
                <div className="text-sm text-gray-500 space-y-1">
                  <p className="font-medium text-gray-700">{t("biometricPhoto.instruction")}</p>
                  <p>{t("biometricPhoto.purpose")}</p>
                  <p className="text-xs text-gray-400">{t("biometricPhoto.specs")}</p>
                  {personalInfo.profilePhoto && (
                    <label className="inline-flex items-center gap-1.5 text-primary-dark hover:text-brand-700 cursor-pointer text-xs font-medium mt-2">
                      <Camera className="w-3.5 h-3.5" />
                      {t("biometricPhoto.change")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 20 * 1024 * 1024) {
                            alert(t("biometricPhoto.sizeError"));
                            return;
                          }
                          try {
                            const compressed = await compressImage(file);
                            setPersonalInfo({ ...personalInfo, profilePhoto: compressed });
                          } catch {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              setPersonalInfo({ ...personalInfo, profilePhoto: ev.target?.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.firstName")} <span className="text-red-500">*</span></label>
                <input type="text" value={personalInfo.firstName} onChange={(e) => setPersonalInfo({ ...personalInfo, firstName: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.lastName")} <span className="text-red-500">*</span></label>
                <input type="text" value={personalInfo.lastName} onChange={(e) => setPersonalInfo({ ...personalInfo, lastName: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.email")}</label>
                <input type="email" value={personalInfo.email} onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.phone")}</label>
                <input type="tel" value={personalInfo.phone} onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.address")} <span className="text-red-500">*</span></label>
                <textarea rows={2} value={personalInfo.address} onChange={(e) => setPersonalInfo({ ...personalInfo, address: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.birthDate")}</label>
                <input type="date" value={personalInfo.birthDate} onChange={(e) => setPersonalInfo({ ...personalInfo, birthDate: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.birthPlace")}</label>
                <input type="text" value={personalInfo.birthPlace} onChange={(e) => setPersonalInfo({ ...personalInfo, birthPlace: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.nationality")} <span className="text-red-500">*</span></label>
                <input type="text" value={personalInfo.nationality} onChange={(e) => setPersonalInfo({ ...personalInfo, nationality: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.maritalStatus")}</label>
<select value={personalInfo.maritalStatus} onChange={(e) => setPersonalInfo({ ...personalInfo, maritalStatus: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20">
                  <option value="">{tp("validation.selectOption")}</option>
                  <option value="single">{t("options.maritalStatusSingle")}</option>
                  <option value="married">{t("options.maritalStatusMarried")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.gender")}</label>
                <select value={personalInfo.gender} onChange={(e) => setPersonalInfo({ ...personalInfo, gender: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20">
                  <option value="">{t("options.selectGender")}</option>
                  <option value="male">{t("options.male")}</option>
                  <option value="female">{t("options.female")}</option>
                  <option value="prefer_not_to_say">{t("options.preferNotToSay")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.preferredLanguage")}</label>
                <select value={personalInfo.preferredLanguage || locale} onChange={(e) => setPersonalInfo({ ...personalInfo, preferredLanguage: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20 bg-white">
                  {/* Endonyms: each language is named in itself. */}
                  <option value="tr">Türkçe</option>
                  <option value="en">English</option>
                  <option value="de">Deutsch</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.driversLicense")}</label>
                <input type="text" value={personalInfo.driversLicense} onChange={(e) => setPersonalInfo({ ...personalInfo, driversLicense: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.linkedin")}</label>
                <input type="url" value={personalInfo.linkedin} onChange={(e) => setPersonalInfo({ ...personalInfo, linkedin: e.target.value })} placeholder={t("placeholders.linkedin")} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.github")}</label>
                <input type="url" value={personalInfo.github} onChange={(e) => setPersonalInfo({ ...personalInfo, github: e.target.value })} placeholder={t("placeholders.github")} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.professionalSummary")}</label>
                <textarea rows={4} value={personalInfo.summary} onChange={(e) => setPersonalInfo({ ...personalInfo, summary: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" placeholder={t("placeholders.summary")} />
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
              <h3 className="font-semibold text-gray-700">{t("account.heading")}</h3>
              <p><span className="font-medium">{t("account.emailVerified")}:</span> {accountInfo.emailVerified ? t("options.yes") : t("options.no")}</p>
              <p><span className="font-medium">{t("account.status")}:</span> {accountInfo.status ? statusLabels[accountInfo.status] || accountInfo.status : "—"}</p>
              <p><span className="font-medium">{t("account.memberSince")}:</span> {accountInfo.createdAt ? new Date(accountInfo.createdAt).toLocaleDateString("tr-TR") : "—"}</p>
              {accountInfo.timezone && <p><span className="font-medium">{t("account.timezone")}:</span> {accountInfo.timezone}</p>}
              {accountInfo.isDataProcessingAccepted && <p><span className="font-medium">{t("account.dataProcessing")}:</span> {t("account.dataProcessingApproved")}</p>}
            </div>
          </div>
        )}

        {activeTab === "visa" && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-gray-900">{tp("sections.visa")}</h2>

            <div>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">{t("target.heading")}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{tp("fields.targetEducationLevel")} <span className="text-red-500">*</span></label>
                  <select value={visaInfo.targetEducationLevel} onChange={(e) => setVisaInfo({ ...visaInfo, targetEducationLevel: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20 bg-white">
                    <option value="">{tp("validation.selectOption")}</option>
                    {TARGET_EDUCATION_LEVEL_OPTIONS.map((level) => (
                      <option key={level.value} value={level.value}>{tOnb(`targetEducationOptions.${level.labelKey}`)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("target.preferredStartDate")}</label>
                  <input type="date" value={visaInfo.preferedStartDate} onChange={(e) => setVisaInfo({ ...visaInfo, preferedStartDate: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("target.financeSource")}</label>
                  <input type="text" value={visaInfo.financeSource} onChange={(e) => setVisaInfo({ ...visaInfo, financeSource: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("target.budgetRange")}</label>
                  <input type="text" value={visaInfo.budgetRange} onChange={(e) => setVisaInfo({ ...visaInfo, budgetRange: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-gray-500">{tp("sections.targetPrograms")}</h4>
                  <button type="button" onClick={() => setVisaInfo((current) => ({ ...current, targetPrograms: [...current.targetPrograms, {}] }))} className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark">
                    <Plus className="w-4 h-4" /> {t("buttons.add")}
                  </button>
                </div>
                {visaInfo.targetPrograms.map((program, i) => (
                  <div key={i} className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-gray-50 p-4 pr-11">
                    <button type="button" aria-label={`${{ tr: "Hedef programı sil", de: "Zielprogramm entfernen", en: "Remove target program" }[locale]} ${i + 1}`} onClick={() => setVisaInfo((current) => ({ ...current, targetPrograms: current.targetPrograms.filter((_, index) => index !== i) }))} className="absolute right-4 top-4 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    {([ ["country", t("targetProgram.country")], ["program", t("targetProgram.program")], ["university", t("targetProgram.university")], ["degreeLevel", t("targetProgram.degree")], ["intakeTerm", t("targetProgram.intakeTerm")] ] as const).map(([field, label]) => (
                      <label key={field} className="block text-sm text-gray-700">
                        <span className="mb-1 block font-medium">{label}</span>
                        <input type="text" value={program[field] || ""} onChange={(event) => setVisaInfo((current) => ({ ...current, targetPrograms: current.targetPrograms.map((entry, index) => index === i ? { ...entry, [field]: event.target.value } : entry) }))} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 focus:border-primary-orange focus:outline-none" />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">{t("visa.heading")}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{tp("fields.passportNumber")}</label>
                  {visaInfo.passportNumberSet && (
                    <div className="mb-2 text-sm text-gray-900">
                      <PassportNumber studentId={session?.user?.id ?? ""} last4={visaInfo.passportNumberLast4} isSet={visaInfo.passportNumberSet} canReveal />
                    </div>
                  )}
                  <input type="text" autoComplete="off" value={visaInfo.passportNumber} placeholder={visaInfo.passportNumberSet ? tGeneral("passport.keepHint") : ""} onChange={(e) => setVisaInfo({ ...visaInfo, passportNumber: e.target.value })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("visa.greenPassport")}</label>
                  <select value={visaInfo.hasGreenPassport ? "yes" : "no"} onChange={(e) => setVisaInfo({ ...visaInfo, hasGreenPassport: e.target.value === "yes" })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20">
                    <option value="no">{t("options.no")}</option>
                    <option value="yes">{t("options.yes")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("visa.appliedBefore")}</label>
                  <select value={visaInfo.appliedVisaBefore ? "yes" : "no"} onChange={(e) => setVisaInfo({ ...visaInfo, appliedVisaBefore: e.target.value === "yes" })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20">
                    <option value="no">{t("options.no")}</option>
                    <option value="yes">{t("options.yes")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("visa.currentlyInProcess")}</label>
                  <select value={visaInfo.currentlyInVisaProcess ? "yes" : "no"} onChange={(e) => setVisaInfo({ ...visaInfo, currentlyInVisaProcess: e.target.value === "yes" })} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-primary-orange focus:ring-2 focus:ring-primary-orange/20">
                    <option value="no">{t("options.no")}</option>
                    <option value="yes">{t("options.yes")}</option>
                  </select>
                </div>
              </div>

              {(visaInfo.passportValidity || visaInfo.schengenEntry || visaInfo.lastSchengenEntryDate || visaInfo.schengen90DaysUsed || visaInfo.previousAbroadExperience || visaInfo.visaRejectionReason) && (
                <div className="mt-4 bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                  <h4 className="font-semibold text-gray-700">{t("visa.history")}</h4>
                  {visaInfo.passportValidity && <p><span className="font-medium">{t("visa.passportValidity")}:</span> {visaInfo.passportValidity}</p>}
                  {visaInfo.schengenEntry && <p><span className="font-medium">{t("visa.schengenEntry")}:</span> {visaInfo.schengenEntry}</p>}
                  {visaInfo.lastSchengenEntryDate && <p><span className="font-medium">{t("visa.lastSchengenEntryDate")}:</span> {visaInfo.lastSchengenEntryDate}</p>}
                  {visaInfo.schengen90DaysUsed && <p><span className="font-medium">{t("visa.schengen90DaysUsed")}:</span> {visaInfo.schengen90DaysUsed}</p>}
                  {visaInfo.previousAbroadExperience && <p><span className="font-medium">{t("visa.previousAbroadExperience")}:</span> {visaInfo.previousAbroadExperience}</p>}
                  {visaInfo.visaRejectionReason && <p><span className="font-medium">{t("visa.visaRejectionReason")}:</span> {visaInfo.visaRejectionReason}</p>}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "education" && (
          <div className="space-y-6">
            {accountInfo.lastGraduatedEducationLevel && (
              <p className="text-sm text-gray-600"><span className="font-medium">Son Mezuniyet Seviyesi:</span> {accountInfo.lastGraduatedEducationLevel}</p>
            )}
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.education")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setEducations([...educations, { id: newId, institution: "", degree: "", field: "", startDate: "", endDate: "", gpa: "", description: "" }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            {educations.map((edu, index) => (
              <div key={edu.id} className="border border-gray-100 rounded-xl p-5 space-y-4 relative">
                <button onClick={() => setEducations(educations.filter(e => e.id !== edu.id))} className="absolute top-4 right-4 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.school")}</label>
                    <input type="text" value={edu.institution} onChange={(e) => { const n = [...educations]; n[index].institution = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.school")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.department")}</label>
                    <input type="text" value={edu.field} onChange={(e) => { const n = [...educations]; n[index].field = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.department")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.degree")} <span className="text-red-500">*</span></label>
                    <select value={edu.degree} onChange={(e) => { const n = [...educations]; n[index].degree = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg">
                      <option value="">{tp("validation.selectOption")}</option>
                      <option value="bachelor">{t("options.degreeBachelors")}</option>
                      <option value="master">{t("options.degreeMasters")}</option>
                      <option value="doctorate">{t("options.degreePhd")}</option>
                      <option value="associate">{t("options.degreeAssociates")}</option>
                      <option value="high_school">{t("options.degreeHighSchool")}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.gpa")}</label>
                    <input type="text" value={edu.gpa} onChange={(e) => { const n = [...educations]; n[index].gpa = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.gpa")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.startDate")}</label>
                    <input type="month" value={edu.startDate} onChange={(e) => { const n = [...educations]; n[index].startDate = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.endDate")}</label>
                    <input type="month" value={edu.endDate} onChange={(e) => { const n = [...educations]; n[index].endDate = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.description")}</label>
                    <textarea rows={2} value={edu.description} onChange={(e) => { const n = [...educations]; n[index].description = e.target.value; setEducations(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.responsibilities")} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "experience" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.experience")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setExperiences([...experiences, { id: newId, company: "", position: "", location: "", startDate: "", endDate: "", current: false, description: "" }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            {experiences.map((exp, index) => (
              <div key={exp.id} className="border border-gray-100 rounded-xl p-5 space-y-4 relative">
                <button onClick={() => setExperiences(experiences.filter(e => e.id !== exp.id))} className="absolute top-4 right-4 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.company")}</label>
                    <input type="text" value={exp.company} onChange={(e) => { const n = [...experiences]; n[index].company = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.company")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.position")}</label>
                    <input type="text" value={exp.position} onChange={(e) => { const n = [...experiences]; n[index].position = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.position")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.location")}</label>
                    <input type="text" value={exp.location} onChange={(e) => { const n = [...experiences]; n[index].location = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.location")} />
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.startDate")}</label>
                      <input type="month" value={exp.startDate} onChange={(e) => { const n = [...experiences]; n[index].startDate = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.endDate")}</label>
                      <input type="month" value={exp.endDate} onChange={(e) => { const n = [...experiences]; n[index].endDate = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" disabled={exp.current} />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={exp.current} onChange={(e) => { const n = [...experiences]; n[index].current = e.target.checked; if (e.target.checked) n[index].endDate = ""; setExperiences(n); }} className="w-4 h-4 text-primary-orange" />
                        <span className="text-sm text-gray-600">{t("fields.ongoing")}</span>
                      </label>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.responsibilities")}</label>
                    <textarea rows={3} value={exp.description} onChange={(e) => { const n = [...experiences]; n[index].description = e.target.value; setExperiences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" placeholder={t("placeholders.responsibilities")} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "languages" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.languages")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setLanguages([...languages, { id: newId, name: "", level: "", certificate: "", score: "" }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            <div className="space-y-4">
              {languages.map((lang, index) => (
                <div key={lang.id} className="flex flex-wrap items-center gap-3 p-4 bg-gray-50 rounded-xl">
                  <select
                    value={lang.name}
                    onChange={(e) => { const n = [...languages]; n[index].name = e.target.value; setLanguages(n); }}
                    className="flex-1 min-w-[120px] px-4 py-2 border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="">{t("fields.languageName")}</option>
                    {languageOptions.map((l) => (
                      <option key={l.id} value={l.name}>{l.name}</option>
                    ))}
                  </select>
                  <select value={lang.level} onChange={(e) => { const n = [...languages]; n[index].level = e.target.value; setLanguages(n); }} className="px-4 py-2 border border-gray-200 rounded-lg">
                    <option value="">{tp("validation.selectOption")}</option>
                    <option value="A1">{t("options.languageA1")}</option>
                    <option value="A2">{t("options.languageA2")}</option>
                    <option value="B1">{t("options.languageB1")}</option>
                    <option value="B2">{t("options.languageB2")}</option>
                    <option value="C1">{t("options.languageC1")}</option>
                    <option value="C2">{t("options.languageC2")}</option>
                  </select>
                  <input type="text" value={lang.certificate} onChange={(e) => { const n = [...languages]; n[index].certificate = e.target.value; setLanguages(n); }} placeholder={t("placeholders.certificateName")} className="w-32 px-4 py-2 border border-gray-200 rounded-lg" />
                  <input type="text" value={lang.score} onChange={(e) => { const n = [...languages]; n[index].score = e.target.value; setLanguages(n); }} placeholder={t("placeholders.scoreDate")} className="w-36 px-4 py-2 border border-gray-200 rounded-lg" />
                  <button onClick={() => setLanguages(languages.filter(l => l.id !== lang.id))} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "skills" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.skills")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setSkills([...skills, { id: newId, name: "", level: 3 }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {skills.map((skill, index) => (
                <div key={skill.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <input type="text" value={skill.name} onChange={(e) => { const n = [...skills]; n[index].name = e.target.value; setSkills(n); }} placeholder={t("fields.skillName")} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg" />
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <button key={level} onClick={() => { const n = [...skills]; n[index].level = level; setSkills(n); }} className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${skill.level >= level ? "bg-primary-orange text-white" : "bg-gray-200 text-gray-500"}`}>
                        {level}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setSkills(skills.filter(s => s.id !== skill.id))} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "certificates" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.certificates")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setCertificates([...certificates, { id: newId, name: "", issuer: "", date: "", url: "" }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            <div className="space-y-4">
              {certificates.map((cert, index) => (
                <div key={cert.id} className="flex flex-wrap items-center gap-3 p-4 bg-gray-50 rounded-xl">
                  <input type="text" value={cert.name} onChange={(e) => { const n = [...certificates]; n[index].name = e.target.value; setCertificates(n); }} placeholder={t("fields.certificateName")} className="flex-1 min-w-[150px] px-4 py-2 border border-gray-200 rounded-lg" />
                  <input type="text" value={cert.issuer} onChange={(e) => { const n = [...certificates]; n[index].issuer = e.target.value; setCertificates(n); }} placeholder={t("fields.issuingOrganization")} className="flex-1 min-w-[150px] px-4 py-2 border border-gray-200 rounded-lg" />
                  <input type="month" value={cert.date} onChange={(e) => { const n = [...certificates]; n[index].date = e.target.value; setCertificates(n); }} className="w-36 px-4 py-2 border border-gray-200 rounded-lg" />
                  <button onClick={() => setCertificates(certificates.filter(c => c.id !== cert.id))} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "references" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">{t("sections.references")}</h2>
              <button
                onClick={() => {
                  const newId = Date.now().toString();
                  setReferences([...references, { id: newId, name: "", title: "", company: "", email: "", phone: "" }]);
                }}
                className="inline-flex items-center gap-1 text-sm text-primary-orange hover:text-primary-dark"
              >
                <Plus className="w-4 h-4" /> {t("buttons.add")}
              </button>
            </div>
            <div className="space-y-4">
              {references.map((ref, index) => (
                <div key={ref.id} className="border border-gray-100 rounded-xl p-5 space-y-4 relative">
                  <button onClick={() => setReferences(references.filter(r => r.id !== ref.id))} className="absolute top-4 right-4 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.referenceName")}</label>
                      <input type="text" value={ref.name} onChange={(e) => { const n = [...references]; n[index].name = e.target.value; setReferences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.title")}</label>
                      <input type="text" value={ref.title} onChange={(e) => { const n = [...references]; n[index].title = e.target.value; setReferences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.organization")}</label>
                      <input type="text" value={ref.company} onChange={(e) => { const n = [...references]; n[index].company = e.target.value; setReferences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.email")}</label>
                      <input type="email" value={ref.email} onChange={(e) => { const n = [...references]; n[index].email = e.target.value; setReferences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{t("fields.phone")}</label>
                      <input type="tel" value={ref.phone} onChange={(e) => { const n = [...references]; n[index].phone = e.target.value; setReferences(n); }} className="w-full px-4 py-2 border border-gray-200 rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}


      </div>
    </div>
  );
}
