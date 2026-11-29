// The exported Lebenslauf is always addressed to German institutions,
// regardless of the language selected in the dashboard.
export const GERMAN_CV_LABELS = {
  title: "Lebenslauf",
  contact: "Kontakt",
  personalInfo: "Persönliche Angaben",
  birth: "Geburtsdatum",
  nationality: "Staatsangehörigkeit",
  maritalStatus: "Familienstand",
  single: "Ledig",
  married: "Verheiratet",
  languages: "Sprachen",
  skills: "Kenntnisse",
  summary: "Profil",
  experience: "Berufserfahrung",
  education: "Ausbildung",
  certificates: "Zertifikate",
  ongoing: "Heute",
  grade: "Notendurchschnitt",
} as const;

export function germanDegreeLabel(degree: string): string {
  const labels: Record<string, string> = {
    bachelor: "Bachelor",
    master: "Master",
    doctorate: "Promotion",
    associate: "Associate Degree",
    high_school: "Abitur",
  };
  return labels[degree] ?? degree;
}
