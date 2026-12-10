import { apiFetch } from "./client";

export interface StudentProfile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  phone: string | null;
  preferredLanguage: string;
  birthDate: string | null;
  gender: string | null;
  image: string | null;
  createdAt: string;
  updatedAt: string;
  studentProfile: Record<string, unknown> | null;
  userId?: string;
  nationality?: string;
  currentEducationLevel?: string;
  targetEducationLevel?: string;
  countryOfResidence?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export async function getStudents(
  page = 1,
  limit = 100
): Promise<PaginatedResponse<StudentProfile>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  return apiFetch<PaginatedResponse<StudentProfile>>(
    `/api/v1/students?${params}`
  );
}

export async function getStudentById(
  id: string
): Promise<StudentProfile> {
  return apiFetch<StudentProfile>(`/api/v1/students/${id}`);
}

export async function deleteStudent(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/students/${id}`, {
    method: "DELETE",
  });
}

export async function permanentDeleteStudent(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/students/${id}/permanent`, {
    method: "DELETE",
  });
}

// The only call that returns the full passport number. Allowed for the
// student themself and the assigned consultant; every call is audit-logged.
export async function revealPassportNumber(
  studentId: string
): Promise<{ passportNumber: string | null }> {
  return apiFetch<{ passportNumber: string | null }>(
    `/api/v1/students/${studentId}/passport-number`
  );
}
