import type { PersonalInfo, Education, Experience, Language, Skill, Certificate, Reference } from "./types";

export const defaultPersonalInfo: PersonalInfo = {
  firstName: "Ahmet",
  lastName: "Yılmaz",
  email: "ahmet.yilmaz@example.com",
  phone: "+90 555 123 45 67",
  address: "Levent Mahallesi, Büyükdere Cd. No:123, Beşiktaş/İstanbul",
  birthDate: "1998-05-15",
  birthPlace: "İstanbul",
  nationality: "Türkiye Cumhuriyeti",
  maritalStatus: "Bekar",
  driversLicense: "B Sınıfı",
  linkedin: "linkedin.com/in/ahmetyilmaz",
  github: "github.com/ahmetyilmaz",
  portfolio: "ahmetyilmaz.com",
  summary: "Yazılım mühendisliği alanında kariyer hedefleyen, analitik düşünme becerisi yüksek, takım çalışmasına yatkın bir bilgisayar mühendisliği öğrencisiyim. 3+ yıl staj ve proje deneyimi ile full-stack geliştirme alanında kendimi geliştirdim.",
};

export const defaultEducations: Education[] = [
  {
    id: "1",
    institution: "Boğaziçi Üniversitesi",
    degree: "Lisans",
    field: "Bilgisayar Mühendisliği",
    startDate: "2020-09",
    endDate: "2024-06",
    gpa: "3.45/4.00",
    description: "Bitirme Projesi: Yapay Zeka ile Görüntü Tanıma Sistemi\nYan Dal: İşletme",
  },
];

export const defaultExperiences: Experience[] = [
  {
    id: "1",
    company: "TechHub Yazılım",
    position: "Stajyer Yazılım Geliştirici",
    location: "İstanbul, Türkiye",
    startDate: "2023-07",
    endDate: "2024-01",
    current: false,
    description: "• Web uygulamaları geliştirme (React, Node.js)\n• Veritabanı optimizasyonu\n• Hata ayıklama ve test süreçleri\n• Agile metodolojileri ile çalışma",
  },
];

export const defaultLanguages: Language[] = [
  {
    id: "1",
    name: "İngilizce",
    level: "C1 - İleri",
    certificate: "IELTS",
    score: "7.0",
  },
  {
    id: "2",
    name: "Almanca",
    level: "A2 - Temel",
    certificate: "Goethe",
    score: "A2",
  },
];

export const defaultSkills: Skill[] = [
  { id: "1", name: "Python", level: 4 },
  { id: "2", name: "JavaScript", level: 4 },
  { id: "3", name: "React", level: 4 },
  { id: "4", name: "Node.js", level: 3 },
  { id: "5", name: "SQL", level: 4 },
  { id: "6", name: "Git", level: 4 },
];

export const defaultCertificates: Certificate[] = [
  {
    id: "1",
    name: "AWS Certified Developer",
    issuer: "Amazon Web Services",
    date: "2024-01",
  },
  {
    id: "2",
    name: "Scrum Master",
    issuer: "Scrum.org",
    date: "2023-08",
  },
];

export const defaultReferences: Reference[] = [
  {
    id: "1",
    name: "Prof. Dr. Mehmet Demir",
    title: "Bilgisayar Mühendisliği Bölüm Başkanı",
    company: "Boğaziçi Üniversitesi",
    email: "mehmet.demir@boun.edu.tr",
    phone: "+90 212 555 12 34",
  },
];
