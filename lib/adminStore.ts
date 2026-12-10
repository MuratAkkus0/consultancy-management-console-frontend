import type { AdminInfo, AdminStats, MonthlyEarnings } from "@/types/admin";
import type { AdvisorInfo, StudentData } from "@/types/advisor";
import type { ApiPayment, Payment } from "@/types/crm";
import { getPayments } from "@/lib/api/payments";
import { getStudents as getStudentsApi, deleteStudent as deleteStudentApi, type StudentProfile } from "@/lib/api/students";
import { getConsultants, getConsultantById, deleteConsultant, updateConsultant, deactivateConsultant, activateConsultant, type UpdateConsultantBody } from "@/lib/api/consultants";
import { getAssignments, getAllAssignmentsPage, createAssignment, permanentDeleteAssignment, type Assignment, type AssignmentSummary } from "@/lib/api/assignments";
import { fetchAllPages } from "@/lib/api/pagination";
import { apiProfileToPreInterview } from "./mappers";

let studentsCache: StudentData[] = [];
let consultantsCache: AdvisorInfo[] = [];
let consultantsLoaded = false;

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

export function getAdminInfo(): AdminInfo {
  return {
    id: "admin1",
    firstName: "Admin",
    lastName: "User",
    email: "admin@edudanisman.com",
  };
}

export async function getAdminStats(): Promise<AdminStats> {
  if (studentsCache.length === 0) {
    await refreshStudents();
  }
  if (!consultantsLoaded) {
    await refreshConsultants();
  }

  const totalStudents = studentsCache.length;
  const unassignedStudents = studentsCache.filter((s) => !s.assignedAdvisorId).length;
  const totalAdvisors = consultantsCache.length;
  const pendingApplications = studentsCache.reduce(
    (sum, s) => sum + s.applications.filter((a) => a.status === "pending").length,
    0
  );
  const upcomingAppointments = studentsCache.reduce(
    (sum, s) => sum + s.appointments.filter((a) => a.status === "upcoming").length,
    0
  );
  return { totalStudents, totalAdvisors, unassignedStudents, pendingApplications, upcomingAppointments };
}

export async function getAdminEarnings(): Promise<MonthlyEarnings[]> {
  const firstPage = await getPayments(1, 100);
  const allPayments: ApiPayment[] = [...firstPage.data];
  const pageCount = Math.ceil(firstPage.pagination.total / 100);
  for (let page = 2; page <= pageCount; page++) {
    const result = await getPayments(page, 100);
    allPayments.push(...result.data);
  }

  const monthMap = new Map<string, { revenue: number; pending: number }>();

  for (const p of allPayments) {
    const amount = Number(p.amount);
    if (!Number.isFinite(amount)) continue;
    const dateValue = p.status === "paid" ? (p.paidAt || p.createdAt) : p.createdAt;
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entry = monthMap.get(key) ?? { revenue: 0, pending: 0 };
    if (p.status === "paid") {
      entry.revenue += amount;
    } else if (p.status === "pending") {
      entry.pending += amount;
    }
    monthMap.set(key, entry);
  }

  const now = new Date();
  const months: MonthlyEarnings[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const data = monthMap.get(key) ?? { revenue: 0, pending: 0 };
    months.push({ month: key, ...data });
  }
  return months;
}

export function getAdvisorName(advisorId: string): string {
  const a = consultantsCache.find((a) => a.id === advisorId);
  return a ? `${a.firstName} ${a.lastName}` : "Atanmamış";
}

export async function getAllStudents(): Promise<(StudentData & { advisorName: string })[]> {
  if (studentsCache.length === 0) {
    await refreshStudents();
  }
  return studentsCache.map((s) => ({
    ...s,
    advisorName: s.assignedAdvisorId ? getAdvisorName(s.assignedAdvisorId) : "Atanmamış",
  }));
}

export function getAllAdvisors(): (AdvisorInfo & { studentCount: number })[] {
  return consultantsCache.map((a) => ({
    ...a,
    studentCount: studentsCache.filter((s) => s.assignedAdvisorId === a.id).length,
  }));
}

export async function loadAdvisors(): Promise<(AdvisorInfo & { studentCount: number })[]> {
  if (studentsCache.length === 0) {
    await refreshStudents();
  }
  if (!consultantsLoaded) {
    await refreshConsultants();
  }
  return getAllAdvisors();
}

/** Keeps the cached list in step after the content-permission switch (AKK-322). */
export function setCachedAdvisorContentPermission(id: string, canManageContent: boolean): void {
  consultantsCache = consultantsCache.map((a) => (a.id === id ? { ...a, canManageContent } : a));
}

export function getAdvisorById(id: string): AdvisorInfo | null {
  return consultantsCache.find((a) => a.id === id) ?? null;
}

export function getAdvisorStudents(advisorId: string): StudentData[] {
  return studentsCache.filter((s) => s.assignedAdvisorId === advisorId);
}

export function getUnassignedStudents(): StudentData[] {
  return studentsCache.filter((s) => !s.assignedAdvisorId);
}

export async function assignStudentToAdvisor(studentId: string, advisorId: string): Promise<void> {
  const student = studentsCache.find((s) => s.id === studentId);
  const resolvedStudentId = student?.userId || studentId;

  let existingAssignments: Assignment[] = [];
  try {
    existingAssignments = await getAssignments({ studentId: resolvedStudentId });
  } catch (e) {
    console.error("Failed to fetch existing assignments:", e);
  }
  for (const a of existingAssignments) {
    try {
      await permanentDeleteAssignment(a.id);
    } catch {
      // assignment already removed
    }
  }

  let consultantId = advisorId;
  try {
    const detail = await getConsultantById(advisorId);
    if (detail.userId) consultantId = detail.userId;
  } catch (e) {
    console.error("Failed to get consultant detail, using profile id:", e);
  }

  await createAssignment({ consultantId, studentId: resolvedStudentId, studentFeedback: "", adminNotes: "" });

  const s = studentsCache.find((s) => s.id === studentId);
  if (s) s.assignedAdvisorId = advisorId;
}

export async function unassignStudent(studentId: string): Promise<void> {
  const student = studentsCache.find((s) => s.id === studentId);
  const resolvedStudentId = student?.userId || studentId;

  try {
    const existingAssignments = await getAssignments({ studentId: resolvedStudentId });
    for (const a of existingAssignments) {
      await permanentDeleteAssignment(a.id);
    }
  } catch (e) {
    console.error("Failed to fetch existing assignments:", e);
  }

  if (student) student.assignedAdvisorId = "";
}

export async function addAdvisor(data: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<void> {
  try {
    const { createConsultant } = await import("@/lib/api/consultants");
    await createConsultant({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      phone: data.phone,
      maxActiveStudents: 100,
    });
    consultantsLoaded = false;
    await refreshConsultants();
  } catch (e) {
    console.error("Failed to create consultant:", e);
    throw e;
  }
}

export async function toggleAdvisorActive(advisorId: string, isActive: boolean): Promise<void> {
  const advisor = consultantsCache.find((a) => a.id === advisorId);
  const targetId = advisor?.userId || advisorId;
  if (isActive) {
    await deactivateConsultant(targetId);
  } else {
    await activateConsultant(targetId);
  }
  if (advisor) advisor.isActive = !isActive;
}

export async function deleteAdvisor(advisorId: string): Promise<void> {
  try {
    await deleteConsultant(advisorId);
  } catch (e: unknown) {
    if (e instanceof Error && "status" in e && (e as { status: number }).status !== 404) throw e;
  }
  consultantsCache = consultantsCache.filter((a) => a.id !== advisorId);
}

export async function updateAdvisor(advisorId: string, data: UpdateConsultantBody): Promise<void> {
  await updateConsultant(advisorId, data);
  await refreshConsultants();
}

export async function deleteStudent(studentId: string): Promise<void> {
  try {
    await deleteStudentApi(studentId);
  } catch (e: unknown) {
    if (e instanceof Error && "status" in e && (e as { status: number }).status !== 404) throw e;
  }
  studentsCache = studentsCache.filter((s) => s.id !== studentId);
}

export function deletePayment(studentId: string, paymentId: number): void {
  const student = studentsCache.find((s) => s.id === studentId);
  if (!student) return;
  student.payments = student.payments.filter((p) => p.id !== paymentId);
}

export function updatePaymentStatus(studentId: string, paymentId: number, status: Payment["status"]): void {
  const student = studentsCache.find((s) => s.id === studentId);
  if (!student) return;
  const payment = student.payments.find((p) => p.id === paymentId);
  if (payment) payment.status = status;
}

export function addPaymentRequest(
  studentId: string,
  data: { title: string; description: string; amount: number }
): void {
  const student = studentsCache.find((s) => s.id === studentId);
  if (!student) return;
  student.payments.push({
    id: Date.now(),
    description: data.description ? `${data.title} — ${data.description}` : data.title,
    amount: data.amount,
    currency: "TRY",
    date: new Date().toISOString().split("T")[0],
    status: "pending",
    category: "consulting",
  });
}

async function refreshConsultants(): Promise<void> {
  try {
    const consultants = await fetchAllPages(getConsultants);
    consultantsCache = consultants.map((u) => ({
      id: u.id,
      userId: u.userId ?? "",
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      phone: u.phone ?? "",
      avatar: `${u.firstName[0] || ""}${u.lastName[0] || ""}`,
      assignedDate: "",
      password: "",
      isActive: u.isActive !== false,
      canManageContent: u.consultantProfile?.canManageContent === true,
    }));
  } catch {
    consultantsCache = [];
  }
  consultantsLoaded = true;
}

async function refreshStudents(): Promise<void> {
  try {
    // Every page of students, then every live assignment in bulk: requests
    // grow with the number of pages, not with the number of students.
    const students = await fetchAllPages(getStudentsApi);
    studentsCache = students.map(mapProfileToStudentData);

    if (!consultantsLoaded) {
      await refreshConsultants();
    }

    // Assignments point at the consultant's user id; the cache is keyed by the
    // id the consultant list returned. Map between them when they differ.
    const consultantByUserId = new Map<string, string>();
    for (const c of consultantsCache) {
      if (c.userId) consultantByUserId.set(c.userId, c.id);
    }

    let assignments: AssignmentSummary[] = [];
    try {
      assignments = await fetchAllPages(getAllAssignmentsPage);
    } catch (e) {
      console.error("Failed to fetch assignments:", e);
    }

    const assignmentMap = new Map<string, string>();
    for (const a of assignments) {
      assignmentMap.set(a.studentId, consultantByUserId.get(a.consultantId) ?? a.consultantId);
    }

    for (const s of studentsCache) {
      const advisorId = assignmentMap.get(s.userId) ?? assignmentMap.get(s.id);
      if (advisorId) s.assignedAdvisorId = advisorId;
    }
  } catch {
    studentsCache = [];
  }
}

function mapProfileToStudentData(user: StudentProfile): StudentData {
  const profile = user.studentProfile ?? {};
  const mappedProfile = {
    id: (profile as Record<string, unknown>).id as string ?? user.id,
    userId: user.id,
    nationality: (profile as Record<string, unknown>).nationality as string ?? "",
    currentEducationLevel: (profile as Record<string, unknown>).currentEducationLevel as string ?? "",
    targetEducationLevel: (profile as Record<string, unknown>).targetEducationLevel as string ?? "",
    countryOfResidence: (profile as Record<string, unknown>).countryOfResidence as string ?? "",
    hasGreenPassport: (profile as Record<string, unknown>).hasGreenPassport as boolean | undefined,
    passportNumberLast4: (profile as Record<string, unknown>).passportNumberLast4 as string | undefined,
    passportNumberSet: (profile as Record<string, unknown>).passportNumberSet as boolean | undefined,
    targetPrograms: (profile as Record<string, unknown>).targetPrograms as Array<Record<string, unknown>> | undefined,
    lastGraduatedEducationLevel: (profile as Record<string, unknown>).lastGraduatedEducationLevel as string | undefined,
    currentSchool: (profile as Record<string, unknown>).currentSchool as string | undefined,
    currentFieldOfStudy: (profile as Record<string, unknown>).currentFieldOfStudy as string | undefined,
    graduationYear: (profile as Record<string, unknown>).graduationYear as number | undefined,
    gpa: (profile as Record<string, unknown>).gpa as number | undefined,
    preferedStartDate: (profile as Record<string, unknown>).preferedStartDate as string | undefined,
    financeSource: (profile as Record<string, unknown>).financeSource as string | undefined,
    budgetRange: (profile as Record<string, unknown>).budgetRange as string | undefined,
    appliedVisaBefore: (profile as Record<string, unknown>).appliedVisaBefore as boolean | undefined,
    currentlyInVisaProcess: (profile as Record<string, unknown>).currentlyInVisaProcess as boolean | undefined,
    cityOfResidence: (profile as Record<string, unknown>).cityOfResidence as string | undefined,
    additionalInfo: (profile as Record<string, unknown>).additionalInfo as string | undefined,
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone ?? "",
      birthDate: user.birthDate ?? "",
      status: user.status,
    },
  };
  const p = apiProfileToPreInterview(mappedProfile, reverseMapEducation, reverseMapTargetEducation);

  return {
    id: user.id,
    userId: user.id,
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
