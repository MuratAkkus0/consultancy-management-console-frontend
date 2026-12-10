import type { AdvisorInfo, AdvisorStats, StudentData, StudentSummary } from "@/types/advisor";
import type { Application, Appointment, Document, Payment, Translation } from "@/types/crm";
import { getStudentById as getStudentByIdApi } from "@/lib/api/students";
import { getMyAssignments } from "@/lib/api/assignments";
import { getMe } from "@/lib/api/me";
import {
  getApplications as apiGetApplications,
  createApplication as apiCreateApplication,
  updateApplication as apiUpdateApplication,
  deleteApplication as apiDeleteApplication,
} from "@/lib/api/applications";
import {
  getAppointments as apiGetAppointments,
  createAppointment as apiCreateAppointment,
  updateAppointment as apiUpdateAppointment,
  deleteAppointment as apiDeleteAppointment,
  type CreateAppointmentBody,
} from "@/lib/api/appointments";
import {
  getPayments as apiGetPayments,
  createPayment as apiCreatePayment,
  updatePayment as apiUpdatePayment,
} from "@/lib/api/payments";
import type { ApiPayment } from "@/types/crm";
import { apiProfileToPreInterview } from "./mappers";

const REVERSE_EDUCATION_MAP: Record<string, string> = {
  high_school: "lise_mezunu",
  bachelor: "universite_mezunu",
  master: "yuksek_lisans",
  associate: "kolej_foundation",
  apprentice: "berufskolleg_ausbildung",
  primary: "lise_ogrencisi",
  secondary: "lise_ogrencisi",
};

function reverseMapEducation(level: string): string {
  return REVERSE_EDUCATION_MAP[level] ?? level;
}

const REVERSE_TARGET_EDUCATION_MAP: Record<string, string> = {
  associate: "almanca_kursu_b1_b2",
  bachelor: "lisans",
  master: "yuksek_lisans",
  apprentice: "berufskolleg_ausbildung",
  secondary: "almanca_kursu_a1_a2",
};

function reverseMapTargetEducation(level: string): string {
  return REVERSE_TARGET_EDUCATION_MAP[level] ?? level;
}

let students: StudentData[] = [];
let advisorInfo: AdvisorInfo | null = null;
let initialized = false;
let myUserId = "";
let myConsultantId = "";

const backendAppIds = new Map<number, string>();
const backendApptIds = new Map<number, string>();
const backendPayIds = new Map<number, string>();

export function getAllStudentData(): StudentData[] {
  return students;
}

export function getAdvisorInfo(): AdvisorInfo | null {
  return advisorInfo;
}

export async function getAdvisorStats(): Promise<AdvisorStats> {
  await ensureInitialized();
  const totalStudents = students.length;
  const pendingApplications = students.reduce(
    (sum, s) => sum + s.applications.filter((a) => a.status === "pending").length,
    0
  );
  const upcomingAppointments = students.reduce(
    (sum, s) => sum + s.appointments.filter((a) => a.status === "upcoming").length,
    0
  );
  return {
    totalStudents,
    pendingApplications,
    upcomingAppointments,
    unreadMessages: 0,
  };
}

export async function getStudents(): Promise<StudentSummary[]> {
  await ensureInitialized();
  return students.map((s) => {
    const latestApp =
      s.applications.length > 0
        ? s.applications[s.applications.length - 1]
        : null;
    return {
      id: s.id,
      firstName: s.preInterview.firstName,
      lastName: s.preInterview.lastName,
      email: s.preInterview.email,
      targetCountry: s.preInterview.targetCountry,
      targetEducationType: s.preInterview.targetEducationType,
      applicationCount: s.applications.length,
      latestStatus: latestApp?.status ?? "none",
      lastActivity: s.lastUpdated,
      assignedDate: "",
    };
  });
}

export async function getStudentById(id: string): Promise<StudentData | null> {
  const existing = students.find((s) => s.id === id);
  if (existing) return existing;

  try {
    const userData = await getStudentByIdApi(id) as unknown as Record<string, unknown>;
    const profile = userData.studentProfile as Record<string, unknown> | undefined;
    if (!profile) return null;

    const mapped = mapProfileToStudentData({
      id: profile.id as string,
      userId: (profile.userId as string) || id,
      nationality: (profile.nationality as string) ?? "",
      currentEducationLevel: (profile.currentEducationLevel as string) ?? "",
      targetEducationLevel: (profile.targetEducationLevel as string) ?? "",
      countryOfResidence: (profile.countryOfResidence as string) ?? "",
      hasGreenPassport: profile.hasGreenPassport as boolean | undefined,
      passportNumberLast4: (profile.passportNumberLast4 as string) ?? undefined,
      passportNumberSet: profile.passportNumberSet as boolean | undefined,
      targetPrograms: profile.targetPrograms as Array<Record<string, unknown>> | undefined,
      lastGraduatedEducationLevel: profile.lastGraduatedEducationLevel as string | undefined,
      currentSchool: profile.currentSchool as string | undefined,
      currentFieldOfStudy: profile.currentFieldOfStudy as string | undefined,
      graduationYear: profile.graduationYear as number | undefined,
      gpa: profile.gpa as number | undefined,
      preferedStartDate: profile.preferedStartDate as string | undefined,
      financeSource: profile.financeSource as string | undefined,
      budgetRange: profile.budgetRange as string | undefined,
      appliedVisaBefore: profile.appliedVisaBefore as boolean | undefined,
      currentlyInVisaProcess: profile.currentlyInVisaProcess as boolean | undefined,
      cityOfResidence: profile.cityOfResidence as string | undefined,
      additionalInfo: profile.additionalInfo as string | undefined,
      user: {
        id: (userData.id as string) || id,
        firstName: (userData.firstName as string) ?? "",
        lastName: (userData.lastName as string) ?? "",
        email: (userData.email as string) ?? "",
        phone: (userData.phone as string) ?? "",
        birthDate: (userData.birthDate as string) ?? "",
        status: (userData.status as string) ?? "active",
      },
    });

    const studentUserId = mapped.userId;

    try {
      const [apiApps, apiAppts, apiPayments] = await Promise.all([
        apiGetApplications({ studentId: studentUserId }).catch(() => []),
        apiGetAppointments({ studentId: studentUserId }).catch(() => []),
        apiGetPayments(1, 100, studentUserId).catch(() => ({ data: [] as ApiPayment[] })),
      ]);

      mapped.applications = apiApps.map((a) => {
        const localId = parseInt(a.id.replace(/-/g, "").slice(0, 8), 16);
        backendAppIds.set(localId, a.id);
        return {
          id: localId,
          institution: a.universityName ?? a.title,
          program: a.targetProgram ?? "",
          location: [a.targetCity, a.targetState].filter(Boolean).join(", "),
          status: a.status === "applied" ? "pending" : a.status === "accepted" ? "approved" : "rejected" as Application["status"],
          applicationDate: a.createdAt?.split("T")[0] ?? "",
          lastUpdate: a.updatedAt?.split("T")[0] ?? "",
          nextInterview: undefined,
        };
      });

      mapped.appointments = apiAppts.map((a) => {
        const localId = parseInt(a.id.replace(/-/g, "").slice(0, 8), 16);
        backendApptIds.set(localId, a.id);
        const startDate = new Date(a.scheduledAt);
        const endDate = new Date(startDate.getTime() + (a.durationMinutes ?? 30) * 60000);
        const timeStr = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        return {
          id: localId,
          title: a.title,
          type: "consulting" as const,
          advisorName: a.consultant ? `${a.consultant.firstName} ${a.consultant.lastName}` : "",
          advisorAvatar: "",
          advisorRole: "Danışman",
          date: a.scheduledAt?.split("T")[0] ?? "",
          startTime: timeStr(startDate),
          endTime: timeStr(endDate),
          location: a.meetingLink ?? "",
          locationType: (a.meetingLink ? "zoom" : "face-to-face") as Appointment["locationType"],
          status: (a.status as Appointment["status"]) ?? "upcoming",
          meetingLink: a.meetingLink,
          notes: a.description,
        };
      });

      mapped.payments = (apiPayments.data ?? []).map((p) => {
        const localId = parseInt(p.id.replace(/-/g, "").slice(0, 8), 16);
        backendPayIds.set(localId, p.id);
        return {
          id: localId,
          description: p.note ?? "",
          amount: p.amount,
          currency: p.currency ?? "EUR",
          date: p.paidAt?.split("T")[0] ?? p.createdAt?.split("T")[0] ?? "",
          status: p.status === "paid" ? "paid" : "pending" as Payment["status"],
          category: "consulting" as const,
        };
      });
    } catch (e) {
      console.error("Failed to load student sub-data:", e);
    }

    students.push(mapped);
    return mapped;
  } catch (e) {
    console.error("Failed to load student:", e);
    return null;
  }
}

// Application CRUD — backed by API
export async function addApplication(studentId: string, app: Application): Promise<void> {
  const s = students.find((s) => s.id === studentId);

  const created = await apiCreateApplication({
    studentId: s?.userId ?? studentId,
    title: app.institution || app.program || "Başvuru",
    universityName: app.institution,
    targetProgram: app.program,
    targetCity: app.location,
    status: app.status === "approved" ? "accepted" : app.status === "rejected" ? "rejected" : "applied",
  });
  app.id = parseInt(created.id.replace(/-/g, "").slice(0, 8), 16);
  backendAppIds.set(app.id, created.id);

  if (s) s.applications.push(app);
}

export async function updateApplication(studentId: string, appId: number, data: Partial<Application>): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const app = s.applications.find((a) => a.id === appId);
  if (app) Object.assign(app, data);

  if (data.status || data.institution) {
    try {
      const apiApp = s.applications.find((a) => a.id === appId);
      if (apiApp) {
        const backendId = findBackendApplicationId(studentId, appId);
        if (backendId) {
          await apiUpdateApplication(backendId, {
            status: data.status === "approved" ? "accepted" : data.status === "rejected" ? "rejected" : data.status === "pending" ? "applied" : undefined,
            universityName: data.institution,
            targetProgram: data.program,
            targetCity: data.location?.split(",")[0]?.trim(),
            targetState: data.location?.split(",").slice(1).join(",").trim() || undefined,
          });
        }
      }
    } catch (e) {
      console.error("Failed to update application:", e);
    }
  }
}

export async function deleteApplication(studentId: string, appId: number): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;

  const backendId = findBackendApplicationId(studentId, appId);
  if (backendId) {
    try {
      await apiDeleteApplication(backendId);
    } catch (e) {
      console.error("Failed to delete application (may be 403 — removing locally):", e);
    }
  }

  s.applications = s.applications.filter((a) => a.id !== appId);
}

// Document CRUD — in-memory only (no backend endpoint)
export function updateDocumentStatus(studentId: string, docId: number, status: Document["status"]): void {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const doc = s.documents.find((d) => d.id === docId);
  if (doc) doc.status = status;
}

export function assignDocument(studentId: string, doc: Document): void {
  const s = students.find((s) => s.id === studentId);
  if (s) s.documents.push(doc);
}

export function removeDocument(studentId: string, docId: number): void {
  const s = students.find((s) => s.id === studentId);
  if (s) {
    s.documents = s.documents.filter((d) => d.id !== docId);
  }
}

export function updateDocumentNote(studentId: string, docId: number, note: string): void {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const doc = s.documents.find((d) => d.id === docId);
  if (doc) doc.advisorNote = note;
}

// Translation CRUD — in-memory only (no backend endpoint)
export function addTranslation(studentId: string, translation: Translation): void {
  const s = students.find((s) => s.id === studentId);
  if (s) s.translations.push(translation);
}

export function updateTranslationStatus(studentId: string, transId: string, status: Translation["status"]): void {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const t = s.translations.find((t) => t.id === transId);
  if (t) {
    t.status = status;
    if (status === "completed") t.completionDate = new Date().toLocaleDateString("tr-TR");
  }
}

// Appointment CRUD — backed by API
export async function addAppointment(studentId: string, appointment: Appointment): Promise<void> {
  const s = students.find((s) => s.id === studentId);

  try {
    const start = new Date(`${appointment.date}T${appointment.startTime}:00`);
    const end = new Date(`${appointment.date}T${appointment.endTime}:00`);
    const durationMinutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000)) || 30;

    const body: CreateAppointmentBody = {
      studentId: s?.userId ?? studentId,
      title: appointment.title,
      scheduledAt: start.toISOString(),
      durationMinutes,
      description: appointment.notes,
      meetingLink: appointment.meetingLink,
    };
    if (myConsultantId) body.consultantId = myConsultantId;
    const created = await apiCreateAppointment(body);
    appointment.id = parseInt(created.id.replace(/-/g, "").slice(0, 8), 16);
    backendApptIds.set(appointment.id, created.id);
  } catch (e) {
    console.error("Failed to create appointment:", e);
  }

  if (s) s.appointments.push(appointment);
}

export async function updateAppointment(studentId: string, apptId: number, data: Partial<Appointment>): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const a = s.appointments.find((a) => a.id === apptId);
  if (a) Object.assign(a, data);

  try {
    const backendId = findBackendAppointmentId(studentId, apptId);
    if (backendId) {
      const updateBody: Record<string, unknown> = {};
      if (data.title) updateBody.title = data.title;
      if (data.notes) updateBody.description = data.notes;
      if (data.meetingLink) updateBody.meetingLink = data.meetingLink;
      if (data.date && data.startTime) {
        updateBody.scheduledAt = new Date(`${data.date}T${data.startTime}:00`).toISOString();
      }
      if (Object.keys(updateBody).length > 0) {
        await apiUpdateAppointment(backendId, updateBody);
      }
    }
  } catch (e) {
    console.error("Failed to update appointment:", e);
  }
}

export async function cancelAppointment(studentId: string, apptId: number): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const a = s.appointments.find((a) => a.id === apptId);
  if (a) a.status = "cancelled";

  try {
    const backendId = findBackendAppointmentId(studentId, apptId);
    if (backendId) {
      await apiDeleteAppointment(backendId);
    }
  } catch (e) {
    console.error("Failed to cancel appointment:", e);
  }
}

export async function deleteAppointment(studentId: string, apptId: number): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;

  const backendId = findBackendAppointmentId(studentId, apptId);
  if (backendId) {
    try {
      await apiDeleteAppointment(backendId);
    } catch (e) {
      console.error("Failed to delete appointment (may be 403 — removing locally):", e);
    }
  }

  s.appointments = s.appointments.filter((a) => a.id !== apptId);
}

// Payment CRUD — backed by API
export async function addPayment(studentId: string, payment: Payment): Promise<void> {
  const s = students.find((s) => s.id === studentId);

  try {
    const created = await apiCreatePayment({
      // The backend expects the student's user id; `studentId` here is the
      // local (student profile) id, like in addApplication/addAppointment.
      studentId: s?.userId ?? studentId,
      amount: payment.amount,
      currency: payment.currency || "EUR",
      note: payment.description,
      status: payment.status === "paid" ? "paid" : "pending",
      paidAt: payment.status === "paid" ? payment.date : undefined,
    });
    payment.id = parseInt(created.id.replace(/-/g, "").slice(0, 8), 16);
    backendPayIds.set(payment.id, created.id);
  } catch (e) {
    console.error("Failed to create payment:", e);
  }

  if (s) s.payments.push(payment);
}

export async function updatePaymentStatus(studentId: string, payId: number, status: Payment["status"]): Promise<void> {
  const s = students.find((s) => s.id === studentId);
  if (!s) return;
  const p = s.payments.find((p) => p.id === payId);
  if (p) p.status = status;

  try {
    const backendId = findBackendPaymentId(studentId, payId);
    if (backendId) {
      await apiUpdatePayment(backendId, {
        status: status === "paid" ? "paid" : "pending",
        paidAt: status === "paid" ? new Date().toISOString() : null,
      });
    }
  } catch (e) {
    console.error("Failed to update payment status:", e);
  }
}

// Backend ID helpers — map internal numeric IDs back to UUIDs
function findBackendApplicationId(studentId: string, localId: number): string | null {
  return backendAppIds.get(localId) ?? null;
}

function findBackendAppointmentId(studentId: string, localId: number): string | null {
  return backendApptIds.get(localId) ?? null;
}

function findBackendPaymentId(studentId: string, localId: number): string | null {
  return backendPayIds.get(localId) ?? null;
}

async function ensureInitialized(): Promise<void> {
  if (initialized) return;
  initialized = true;

  try {
    const me = await getMe();
    myUserId = me.id;
    myConsultantId = me.consultantProfile?.id ?? "";

    advisorInfo = {
      id: me.id,
      firstName: me.firstName,
      lastName: me.lastName,
      email: me.email,
      phone: "",
      avatar: `${me.firstName[0] || ""}${me.lastName[0] || ""}`,
      assignedDate: "",
      password: "",
    };

    let studentUserIds: string[] = [];
    try {
      const assignments = await getMyAssignments();
      console.log("[assignments] full data:", JSON.stringify(assignments, null, 2));
      studentUserIds = assignments.map((a) => a.studentId);
    } catch {
      // fallback: no assignments found
    }

    students = [];
    if (studentUserIds.length > 0) {
      for (const sid of studentUserIds) {
        await getStudentById(sid);
      }
    }
  } catch (e) {
    console.error("Failed to initialize advisor store:", e);
    students = [];
  }
}

function mapProfileToStudentData(profile: {
  id: string;
  userId: string;
  nationality: string;
  currentEducationLevel: string;
  targetEducationLevel: string;
  countryOfResidence: string;
  hasGreenPassport?: boolean;
  passportNumberLast4?: string;
  passportNumberSet?: boolean;
  targetPrograms?: Array<{ country?: string; program?: string; [key: string]: unknown }>;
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
  user: { id: string; firstName: string; lastName: string; email: string; phone?: string; birthDate?: string; status: string };
}): StudentData {
  const p = apiProfileToPreInterview(profile, reverseMapEducation, reverseMapTargetEducation);

  return {
    id: profile.id,
    userId: profile.user?.id ?? profile.userId ?? "",
    preInterview: p,
    applications: [],
    documents: [],
    appointments: [],
    payments: [],
    translations: [],
    notes: [],
    assignedAdvisorId: "",
    lastUpdated: "",
  };
}
