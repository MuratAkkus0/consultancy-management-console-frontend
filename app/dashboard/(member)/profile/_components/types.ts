export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa: string;
  description: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Language {
  id: string;
  name: string;
  level: string;
  certificate: string;
  score: string;
}

export interface Skill {
  id: string;
  name: string;
  level: number;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url?: string;
}

export interface Reference {
  id: string;
  name: string;
  title: string;
  company: string;
  email: string;
  phone: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  url: string;
}

export interface PersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  birthDate: string;
  birthPlace: string;
  nationality: string;
  maritalStatus: string;
  driversLicense: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  profilePhoto?: string;
  gender?: string;
  preferredLanguage?: string;
}

export type TabType = "personal" | "visa" | "education" | "experience" | "languages" | "skills" | "certificates" | "references";
