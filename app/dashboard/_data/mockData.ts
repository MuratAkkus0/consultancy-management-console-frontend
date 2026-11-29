import type { AdvisorInfo } from "@/types/advisor";
import type { AdminInfo } from "@/types/admin";
import type { Application, Appointment, Document, Payment, Course, Chat, ChatMessage } from "@/types/crm";
import type { StudentData, AdvisorNote } from "@/types/advisor";
import { MASTER_DOCUMENT_LIST, createDocumentFromTemplate } from "@/types/documents";

// PreInterview helper factory
function pre(
  first: string, last: string, country: string, eduType: string, field: string
) {
  return {
    firstName: first, lastName: last, email: `${first.toLowerCase()}.${last.toLowerCase()}@edu.com`,
    phone: "+90 555 111 22 33", birthDate: "01.01.2000", nationality: "Türkiye",
    country, city: "İstanbul", educationStatus: "bachelor", school: "İstanbul Üniversitesi",
    department: field, graduationYear: "2023", gpa: "3.40",
    englishLevel: "B2", germanLevel: "A1", certificates: "",
    hasGreenPassport: false, passportNumber: "", passportValidity: "",
    schengenEntry: false, schengen90DaysUsed: false,
    targetCountry: country, targetEducationType: eduType, targetStartDate: "2025-09",
    targetField: field, previousAbroadExperience: false, fundingSource: "aile",
    monthlyBudget: "1000", previousVisaApplication: false, visaRejectionReason: "",
    currentVisaProcess: false, expectations: "", notes: "", consent: true,
  };
}

function sampleDoc(templateId: string, overrides: { status: Document["status"]; uploadDate: string; fileName?: string; advisorNote?: string }): Document {
  const tmpl = MASTER_DOCUMENT_LIST.find(t => t.id === templateId)!;
  const base = createDocumentFromTemplate(tmpl, overrides.advisorNote);
  return { ...base, ...overrides };
}

const s1Docs: Document[] = [
  sampleDoc("passport", { status: "approved", uploadDate: "10.01.2025", fileName: "passport.pdf" }),
  sampleDoc("national_id", { status: "approved", uploadDate: "10.01.2025", fileName: "kimlik.pdf" }),
  sampleDoc("bachelor_diploma", { status: "approved", uploadDate: "12.01.2025", fileName: "diploma.pdf" }),
  sampleDoc("bachelor_transcript", { status: "pending", uploadDate: "20.02.2025", fileName: "transkript.pdf" }),
  sampleDoc("language_certificate", { status: "missing", uploadDate: "", advisorNote: "IELTS 6.5 veya üzeri bir skor" }),
  sampleDoc("motivation_letter", { status: "approved", uploadDate: "05.02.2025", fileName: "niyet-mektubu.pdf" }),
  sampleDoc("reference_letter", { status: "missing", uploadDate: "" }),
  sampleDoc("cv", { status: "approved", uploadDate: "15.01.2025", fileName: "cv.pdf" }),
];

const s2Docs: Document[] = [
  sampleDoc("passport", { status: "approved", uploadDate: "20.02.2025", fileName: "passport.pdf" }),
  sampleDoc("national_id", { status: "missing", uploadDate: "" }),
  sampleDoc("biometric_photo", { status: "missing", uploadDate: "" }),
  sampleDoc("high_school_diploma", { status: "pending", uploadDate: "01.03.2025", fileName: "lise-diplomasi.pdf" }),
  sampleDoc("high_school_transcript", { status: "missing", uploadDate: "" }),
];

const s3Docs: Document[] = [
  sampleDoc("passport", { status: "approved", uploadDate: "10.01.2025", fileName: "passport.pdf" }),
  sampleDoc("bachelor_diploma", { status: "approved", uploadDate: "12.01.2025", fileName: "lisans-diplomasi.pdf" }),
  sampleDoc("bachelor_transcript", { status: "pending", uploadDate: "20.01.2025", fileName: "transkript.pdf" }),
  sampleDoc("cv", { status: "approved", uploadDate: "10.01.2025", fileName: "cv.pdf" }),
  sampleDoc("gre_gmat", { status: "pending", uploadDate: "15.03.2025", fileName: "gre-sonuc.pdf" }),
  sampleDoc("language_certificate", { status: "missing", uploadDate: "", advisorNote: "IELTS 7.0 hedefleniyor" }),
];

const s4Docs: Document[] = [
  sampleDoc("passport", { status: "missing", uploadDate: "" }),
  sampleDoc("biometric_photo", { status: "missing", uploadDate: "" }),
  sampleDoc("high_school_diploma", { status: "missing", uploadDate: "" }),
];

export const mockStudentsData: StudentData[] = [
  {
    id: "s1",
    userId: "s1",
    preInterview: pre("Ali", "Yılmaz", "Almanya", "master", "Data Science"),
    applications: [
      {
        id: 101, institution: "Technical University of Munich", program: "Data Science MSc",
        location: "Münih, Almanya", status: "approved", applicationDate: "15.01.2025",
        lastUpdate: "10.03.2025 - Kabul mektubu iletildi.",
      },
      {
        id: 102, institution: "Ludwig Maximilian University", program: "Computer Science MSc",
        location: "Münih, Almanya", status: "interview", applicationDate: "01.02.2025",
        nextInterview: { date: "25 Mart 2025", time: "15:00", platform: "Zoom" },
      },
    ],
    documents: s1Docs, appointments: [
      { id: 1, title: "Başvuru Değerlendirme", type: "consulting", advisorName: "Ayşe Demir", advisorAvatar: "AD", advisorRole: "Kıdemli Danışman", date: "18 Temmuz 2026", startTime: "10:00", endTime: "11:00", location: "Zoom", locationType: "zoom", status: "upcoming", notes: "TUM başvurusu için son durum değerlendirilecek" },
      { id: 2, title: "Vize Hazırlık Görüşmesi", type: "visa", advisorName: "Mehmet Yılmaz", advisorAvatar: "MY", advisorRole: "Vize Uzmanı", date: "22 Temmuz 2026", startTime: "14:00", endTime: "15:00", location: "Ofis", locationType: "face-to-face", status: "upcoming", notes: "Vize evrakları kontrol edilecek" },
      { id: 3, title: "İlk Görüşme", type: "consulting", advisorName: "Ayşe Demir", advisorAvatar: "AD", advisorRole: "Kıdemli Danışman", date: "01 Temmuz 2026", startTime: "11:00", endTime: "12:00", location: "Zoom", locationType: "zoom", status: "completed" },
    ], payments: [], translations: [], notes: [],
    assignedAdvisorId: "a1", lastUpdated: "10.03.2025",
  },
  {
    id: "s2",
    userId: "s2",
    preInterview: pre("Zeynep", "Kara", "İngiltere", "bachelor", "Business Administration"),
    applications: [
      {
        id: 201, institution: "University College London", program: "Business Administration BSc",
        location: "Londra, İngiltere", status: "pending", applicationDate: "20.02.2025",
        lastUpdate: "05.03.2025 - Belgeleriniz alındı, değerlendirme devam ediyor.",
      },
    ],
    documents: s2Docs, appointments: [
      { id: 4, title: "Belge Kontrolü", type: "application", advisorName: "Zeynep Kaya", advisorAvatar: "ZK", advisorRole: "Dil Eğitmeni", date: "20 Temmuz 2026", startTime: "09:00", endTime: "09:45", location: "Zoom", locationType: "zoom", status: "upcoming" },
    ], payments: [], translations: [], notes: [],
    assignedAdvisorId: "a1", lastUpdated: "05.03.2025",
  },
  {
    id: "s3",
    userId: "s3",
    preInterview: pre("Mehmet", "Öz", "Kanada", "master", "Computer Engineering"),
    applications: [
      {
        id: 301, institution: "University of Toronto", program: "Computer Engineering MSc",
        location: "Toronto, Kanada", status: "rejected", applicationDate: "10.01.2025",
        lastUpdate: "01.03.2025 - Maalesef başvurunuz kabul edilmedi.",
      },
      {
        id: 302, institution: "University of British Columbia", program: "Software Engineering MSc",
        location: "Vancouver, Kanada", status: "pending", applicationDate: "05.02.2025",
      },
      {
        id: 303, institution: "McGill University", program: "AI & Robotics MSc",
        location: "Montreal, Kanada", status: "interview", applicationDate: "15.02.2025",
        nextInterview: { date: "30 Mart 2025", time: "11:00", platform: "Google Meet" },
      },
    ],
    documents: s3Docs, appointments: [
      { id: 5, title: "Mülakat Hazırlığı", type: "application", advisorName: "Ayşe Demir", advisorAvatar: "AD", advisorRole: "Kıdemli Danışman", date: "25 Temmuz 2026", startTime: "15:00", endTime: "16:00", location: "Zoom", locationType: "zoom", status: "upcoming", notes: "McGill mülakatı provası" },
      { id: 6, title: "Dil Seviye Tespiti", type: "language", advisorName: "Zeynep Kaya", advisorAvatar: "ZK", advisorRole: "Dil Eğitmeni", date: "28 Temmuz 2026", startTime: "10:00", endTime: "11:00", location: "Ofis", locationType: "face-to-face", status: "upcoming" },
      { id: 7, title: "UBC Başvuru Takibi", type: "application", advisorName: "Mehmet Yılmaz", advisorAvatar: "MY", advisorRole: "Vize Uzmanı", date: "05 Temmuz 2026", startTime: "13:00", endTime: "13:30", location: "Telefon", locationType: "phone", status: "completed" },
    ], payments: [], translations: [], notes: [],
    assignedAdvisorId: "a1", lastUpdated: "15.03.2025",
  },
  {
    id: "s4",
    userId: "s4",
    preInterview: pre("Elif", "Demir", "Almanya", "bachelor", "Industrial Engineering"),
    applications: [],
    documents: s4Docs, appointments: [], payments: [], translations: [], notes: [],
    assignedAdvisorId: "a1", lastUpdated: "01.03.2025",
  },
];

export const applicationsData: Application[] = [
  {
    id: 1,
    institution: "University College London",
    program: "Computer Science BSc",
    location: "Londra, İngiltere",
    status: "approved",
    applicationDate: "15.01.2025",
  },
  {
    id: 2,
    institution: "Ludwig Maximilian University",
    program: "Data Science MSc",
    location: "Münih, Almanya",
    status: "interview",
    applicationDate: "01.02.2025",
    nextInterview: { date: "25 Mart 2025", time: "15:00", platform: "Zoom", link: "https://zoom.us/j/example" },
  },
  {
    id: 3,
    institution: "University of Toronto",
    program: "Business Administration",
    location: "Toronto, Kanada",
    status: "pending",
    applicationDate: "10.02.2025",
    lastUpdate: "15.02.2025 - Belgeleriniz alındı, değerlendirme devam ediyor.",
  },
];

export const appointmentsData: Appointment[] = [
  {
    id: 1,
    title: "Üniversite Başvuru Danışmanlığı",
    type: "consulting",
    advisorName: "Ayşe Demir",
    advisorAvatar: "AD",
    advisorRole: "Kıdemli Eğitim Danışmanı",
    date: "2025-03-25",
    startTime: "14:00",
    endTime: "14:45",
    location: "Zoom Toplantısı",
    locationType: "zoom",
    status: "upcoming",
    meetingLink: "https://zoom.us/j/123456789",
    notes: "Başvuru belgelerinizi hazır bulundurun",
  },
  {
    id: 2,
    title: "Vize Başvuru Süreci",
    type: "visa",
    advisorName: "Mehmet Yılmaz",
    advisorAvatar: "MY",
    advisorRole: "Vize Uzmanı",
    date: "2025-03-28",
    startTime: "11:00",
    endTime: "11:30",
    location: "İstanbul Ofis - Levent",
    locationType: "face-to-face",
    status: "upcoming",
    meetingLink: "https://maps.app.goo.gl/abc123",
    notes: "Pasaport ve vize fotoğraflarınızı getirin",
  },
  {
    id: 3,
    title: "IELTS Hazırlık Planlaması",
    type: "language",
    advisorName: "Zeynep Kaya",
    advisorAvatar: "ZK",
    advisorRole: "Dil Eğitmeni",
    date: "2025-03-20",
    startTime: "15:00",
    endTime: "15:30",
    location: "Google Meet",
    locationType: "meet",
    status: "completed",
    meetingLink: "https://meet.google.com/abc-defg-hij",
  },
  {
    id: 4,
    title: "İlk Danışmanlık Görüşmesi",
    type: "consulting",
    advisorName: "Ayşe Demir",
    advisorAvatar: "AD",
    advisorRole: "Kıdemli Eğitim Danışmanı",
    date: "2025-03-10",
    startTime: "10:00",
    endTime: "10:45",
    location: "Zoom Toplantısı",
    locationType: "zoom",
    status: "completed",
    meetingLink: "https://zoom.us/j/987654321",
  },
  {
    id: 5,
    title: "Scholarship Görüşmesi",
    type: "consulting",
    advisorName: "Mehmet Yılmaz",
    advisorAvatar: "MY",
    advisorRole: "Vize Uzmanı",
    date: "2025-03-15",
    startTime: "09:00",
    endTime: "09:30",
    location: "Google Meet",
    locationType: "meet",
    status: "cancelled",
    meetingLink: "https://meet.google.com/xyz-abcd-efg",
    notes: "Danışman tarafından iptal edildi",
  },
];

export const documentsData: Document[] = [
  { id: 1, name: "Pasaport", category: "identity", uploadDate: "10.01.2025", status: "approved", icon: "📘", required: true },
  { id: 2, name: "Transkript (Lisans)", category: "academic", uploadDate: "12.01.2025", status: "approved", icon: "📊", required: true },
  { id: 3, name: "IELTS Sertifikası", category: "language", uploadDate: "20.02.2025", status: "pending", icon: "🎓", required: true },
  { id: 4, name: "Niyet Mektubu", category: "academic", uploadDate: "", status: "missing", icon: "📄", required: true },
  { id: 5, name: "Referans Mektubu", category: "other", uploadDate: "05.02.2025", status: "approved", icon: "✉️", required: false },
];

export const paymentsData: Payment[] = [
  { id: 1, description: "UCL Başvuru Ücreti", amount: 2500, currency: "₺", date: "10.01.2025", status: "paid", category: "application", invoiceUrl: "#" },
  { id: 3, description: "Danışmanlık Paketi - Standart", amount: 3500, currency: "₺", date: "15.03.2025", status: "pending", category: "consulting" },
  { id: 6, description: "LMU Başvuru Ücreti", amount: 2000, currency: "₺", date: "20.02.2025", status: "refunded", category: "application" }
];

export const coursesData: Course[] = [
  {
    id: 1,
    language: "İngilizce",
    level: "IELTS Hazırlık - Orta Üstü (B2)",
    institution: "British Culture Language School",
    startDate: "01.02.2025",
    endDate: "30.09.2026",
    schedule: "Haftada 3 gün (Pazartesi-Çarşamba-Cuma) • 14:00-16:00",
    instructor: "Sarah Johnson",
    status: "active",
    color: "#2563EB",
    maxStudents: 15, studentIds: ["s1", "s2"], advisorId: "a1",
  },
  {
    id: 2,
    language: "Almanca",
    level: "Başlangıç (A1)",
    institution: "Goethe Enstitüsü İstanbul",
    startDate: "10.03.2025",
    endDate: "10.06.2025",
    schedule: "Haftada 2 gün (Salı-Perşembe) • 18:00-20:00",
    instructor: "Hans Mueller",
    status: "active",
    color: "#DC2626",
    maxStudents: 20, studentIds: ["s3"], advisorId: "a1",
  },
  {
    id: 3,
    language: "İngilizce",
    level: "Akademik Yazma (C1)",
    institution: "Cambridge English Academy",
    startDate: "01.11.2024",
    endDate: "31.01.2025",
    schedule: "Haftada 2 gün (Cumartesi-Pazar) • 10:00-12:30",
    instructor: "Emily Clark",
    status: "completed",
    certificate: "Cambridge C1 Advanced - 186",
    color: "#059669",
    maxStudents: 12, studentIds: ["s1", "s4"], advisorId: "a1",
  },
];

export const mockAdmin: AdminInfo = {
  id: "admin1",
  firstName: "Admin",
  lastName: "User",
  email: "admin@edudanisman.com",
};

export const mockAdvisors: AdvisorInfo[] = [
  {
    id: "a1",
    firstName: "Ayşe",
    lastName: "Demir",
    email: "ayse.demir@edudanisman.com",
    phone: "+90 532 123 45 67",
    avatar: "AD",
    assignedDate: "15.03.2025",
    password: "123456",
  },
  {
    id: "a2",
    firstName: "Mehmet",
    lastName: "Yılmaz",
    email: "mehmet.yilmaz@edudanisman.com",
    phone: "+90 532 234 56 78",
    avatar: "MY",
    assignedDate: "01.01.2024",
    password: "123456",
  },
  {
    id: "a3",
    firstName: "Zeynep",
    lastName: "Kaya",
    email: "zeynep.kaya@edudanisman.com",
    phone: "+90 532 345 67 89",
    avatar: "ZK",
    assignedDate: "10.06.2024",
    password: "123456",
  },
];

export const mockAdvisor = mockAdvisors[0];

export const chatsData = [
  {
    id: 1,
    name: "Ayşe Demir",
    avatar: "AD",
    lastMessage: "IELTS belgenizi yüklediğinizde incelemeye alacağım.",
    lastMessageTime: "14:30",
    unreadCount: 2,
    isOnline: true,
    messages: [],
  },
  {
    id: 2,
    name: "University College London",
    avatar: "UC",
    lastMessage: "Your application has been received.",
    lastMessageTime: "Dün",
    unreadCount: 0,
    isOnline: false,
    messages: [],
  },
  {
    id: 3,
    name: "Mehmet Yılmaz",
    avatar: "MY",
    lastMessage: "Vize başvurunuz için evrakları hazırlayalım.",
    lastMessageTime: "12:00",
    unreadCount: 1,
    isOnline: false,
    messages: [],
  },
];
