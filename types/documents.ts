import type { Document } from "./crm";

export type DocumentGroup =
  | "general"
  | "bachelor"
  | "master"
  | "phd"
  | "ausbildung"
  | "studienkolleg"
  | "language_course"
  | "sec81a";

export const GROUP_ORDER: DocumentGroup[] = [
  "general",
  "bachelor",
  "master",
  "phd",
  "ausbildung",
  "studienkolleg",
  "language_course",
  "sec81a",
];

export type Sec81aSubgroup =
  | "personal"
  | "education"
  | "professional"
  | "equivalency"
  | "employer"
  | "language"
  | "family"
  | "visa"
  | "other";

export const SEC81A_SUBGROUP_ORDER: Sec81aSubgroup[] = [
  "personal",
  "education",
  "professional",
  "equivalency",
  "employer",
  "language",
  "family",
  "visa",
  "other",
];

export interface DocumentTemplate {
  id: string;
  nameKey: string;
  groups: DocumentGroup[];
  sec81aSubgroup?: Sec81aSubgroup;
  icon: string;
  descriptionKey: string;
  category: Document["category"];
}

export const MASTER_DOCUMENT_LIST: DocumentTemplate[] = [
  // ── General ──────────────────────────────────────────────────────────────
  {
    id: "passport",
    nameKey: "passport",
    groups: ["general", "sec81a", "language_course"],
    sec81aSubgroup: "personal",
    icon: "📘",
    descriptionKey: "",
    category: "identity",
  },
  {
    id: "national_id",
    nameKey: "nationalId",
    groups: ["general", "sec81a"],
    sec81aSubgroup: "personal",
    icon: "🪪",
    descriptionKey: "",
    category: "identity",
  },
  {
    id: "biometric_photo",
    nameKey: "biometricPhoto",
    groups: ["general", "sec81a"],
    sec81aSubgroup: "personal",
    icon: "📸",
    descriptionKey: "",
    category: "identity",
  },
  {
    id: "cv",
    nameKey: "cv",
    groups: ["general", "sec81a"],
    sec81aSubgroup: "professional",
    icon: "📄",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "motivation_letter",
    nameKey: "motivationLetter",
    groups: ["general", "phd", "studienkolleg"],
    icon: "✉️",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "language_certificate",
    nameKey: "languageCertificate",
    groups: ["general", "studienkolleg", "sec81a"],
    sec81aSubgroup: "language",
    icon: "🌐",
    descriptionKey: "",
    category: "language",
  },
  {
    id: "reference_letter",
    nameKey: "referenceLetter",
    groups: ["general", "master", "phd", "ausbildung"],
    icon: "📋",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "other_documents",
    nameKey: "otherDocuments",
    groups: ["general", "sec81a"],
    sec81aSubgroup: "other",
    icon: "📎",
    descriptionKey: "",
    category: "other",
  },

  // ── Bachelor (Lisans) ───────────────────────────────────────────────────
  {
    id: "high_school_diploma",
    nameKey: "highSchoolDiploma",
    groups: ["bachelor", "ausbildung", "studienkolleg"],
    icon: "🎓",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "high_school_transcript",
    nameKey: "highSchoolTranscript",
    groups: ["bachelor", "ausbildung", "studienkolleg"],
    icon: "📊",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "osym_result",
    nameKey: "osymResult",
    groups: ["bachelor"],
    icon: "📋",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "university_certificate",
    nameKey: "universityCertificate",
    groups: ["bachelor"],
    icon: "📜",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "university_transcript",
    nameKey: "universityTranscript",
    groups: ["bachelor"],
    icon: "📊",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "university_diploma",
    nameKey: "universityDiploma",
    groups: ["bachelor"],
    icon: "🎓",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "internship_docs",
    nameKey: "internshipDocs",
    groups: ["bachelor", "master", "ausbildung"],
    icon: "💼",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "work_experience",
    nameKey: "workExperience",
    groups: ["bachelor", "master", "ausbildung"],
    icon: "🏢",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "portfolio",
    nameKey: "portfolio",
    groups: ["bachelor", "master"],
    icon: "🎨",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "testas_result",
    nameKey: "testasResult",
    groups: ["bachelor"],
    icon: "📝",
    descriptionKey: "",
    category: "academic",
  },

  // ── Master (Yüksek Lisans) ──────────────────────────────────────────────
  {
    id: "bachelor_diploma",
    nameKey: "bachelorDiploma",
    groups: ["master"],
    icon: "🎓",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "bachelor_transcript",
    nameKey: "bachelorTranscript",
    groups: ["master"],
    icon: "📊",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "diploma_supplement",
    nameKey: "diplomaSupplement",
    groups: ["master"],
    icon: "📋",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "course_descriptions",
    nameKey: "courseDescriptions",
    groups: ["master"],
    icon: "📚",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "gre_gmat",
    nameKey: "greGmat",
    groups: ["master"],
    icon: "📝",
    descriptionKey: "",
    category: "academic",
  },

  // ── PhD (Doktora) ──────────────────────────────────────────────────────
  {
    id: "masters_diploma",
    nameKey: "mastersDiploma",
    groups: ["phd"],
    icon: "🎓",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "masters_transcript",
    nameKey: "mastersTranscript",
    groups: ["phd"],
    icon: "📊",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "masters_thesis",
    nameKey: "mastersThesis",
    groups: ["phd"],
    icon: "📖",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "research_proposal",
    nameKey: "researchProposal",
    groups: ["phd"],
    icon: "🔬",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "publication_list",
    nameKey: "publicationList",
    groups: ["phd"],
    icon: "📚",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "academic_cv",
    nameKey: "academicCv",
    groups: ["phd"],
    icon: "📄",
    descriptionKey: "",
    category: "other",
  },

  // ── Ausbildung ──────────────────────────────────────────────────────────
  {
    id: "health_report",
    nameKey: "healthReport",
    groups: ["ausbildung"],
    icon: "🏥",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "visa_docs",
    nameKey: "visaDocs",
    groups: ["ausbildung", "studienkolleg", "language_course"],
    icon: "🛂",
    descriptionKey: "",
    category: "other",
  },

  // ── Studienkolleg ────────────────────────────────────────────────────────
  // (additional specific items already covered above)

  // ── Language Course (Dil Kursu) ──────────────────────────────────────────
  {
    id: "acceptance_letter",
    nameKey: "acceptanceLetter",
    groups: ["language_course"],
    icon: "📩",
    descriptionKey: "",
    category: "other",
  },

  // ── §81a (Ön İkamet İzni) ──────────────────────────────────────────────
  {
    id: "ikametgah",
    nameKey: "ikametgah",
    groups: ["sec81a"],
    sec81aSubgroup: "personal",
    icon: "🏠",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "diploma",
    nameKey: "diploma",
    groups: ["sec81a"],
    sec81aSubgroup: "education",
    icon: "🎓",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "transcript",
    nameKey: "transcript",
    groups: ["sec81a"],
    sec81aSubgroup: "education",
    icon: "📊",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "student_certificate",
    nameKey: "studentCertificate",
    groups: ["sec81a"],
    sec81aSubgroup: "education",
    icon: "📜",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "work_contract",
    nameKey: "workContract",
    groups: ["sec81a"],
    sec81aSubgroup: "professional",
    icon: "📝",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "employer_letter",
    nameKey: "employerLetter",
    groups: ["sec81a"],
    sec81aSubgroup: "employer",
    icon: "📃",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "equivalency_application",
    nameKey: "equivalencyApplication",
    groups: ["sec81a"],
    sec81aSubgroup: "equivalency",
    icon: "✅",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "equivalency_result",
    nameKey: "equivalencyResult",
    groups: ["sec81a"],
    sec81aSubgroup: "equivalency",
    icon: "✅",
    descriptionKey: "",
    category: "academic",
  },
  {
    id: "marriage_certificate",
    nameKey: "marriageCertificate",
    groups: ["sec81a"],
    sec81aSubgroup: "family",
    icon: "💍",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "child_identity",
    nameKey: "childIdentity",
    groups: ["sec81a"],
    sec81aSubgroup: "family",
    icon: "👶",
    descriptionKey: "",
    category: "other",
  },
  {
    id: "residence_permit",
    nameKey: "residencePermit",
    groups: ["sec81a"],
    sec81aSubgroup: "visa",
    icon: "🪪",
    descriptionKey: "",
    category: "other",
  },
];

let nextDocId = 100;

export function createDocumentFromTemplate(
  template: DocumentTemplate,
  advisorNote?: string,
): Document {
  const id = nextDocId++;
  return {
    id,
    name: template.nameKey.split(".").pop() || template.id,
    nameKey: `templates.${template.nameKey}`,
    category: template.category,
    uploadDate: "",
    status: "missing",
    icon: template.icon,
    required: true,
    templateId: template.id,
    advisorNote: advisorNote || "",
    fileName: undefined,
  };
}

export function getDocumentTemplate(id: string): DocumentTemplate | undefined {
  return MASTER_DOCUMENT_LIST.find((t) => t.id === id);
}
