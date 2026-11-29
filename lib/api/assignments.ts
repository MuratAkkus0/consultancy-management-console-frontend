import { apiFetch } from "./client";

export interface Assignment {
  id: string;
  consultantId: string;
  studentId: string;
  studentFeedback?: string;
  adminNotes?: string;
  consultantNotes: string[];
  createdAt?: string;
  updatedAt?: string;
  consultant?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  student?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface CreateAssignmentBody {
  consultantId: string;
  studentId: string;
  studentFeedback?: string;
  adminNotes?: string;
  consultantNotes?: string[];
}

export interface UpdateAssignmentBody {
  studentFeedback?: string;
  adminNotes?: string;
  consultantNotes?: string[];
}

export async function getAssignments(filters?: {
  consultantId?: string;
  studentId?: string;
}): Promise<Assignment[]> {
  const params = new URLSearchParams();
  if (filters?.consultantId) params.set("consultantId", filters.consultantId);
  if (filters?.studentId) params.set("studentId", filters.studentId);
  const qs = params.toString();
  const res = await apiFetch<{ data: Assignment[]; pagination?: unknown }>(`/api/v1/assignments${qs ? `?${qs}` : ""}`);
  return Array.isArray(res) ? res : res.data ?? [];
}

export async function getMyAssignments(): Promise<Assignment[]> {
  const res = await apiFetch<{ data: Assignment[]; pagination?: unknown }>("/api/v1/me/assignments");
  return Array.isArray(res) ? res : res.data ?? [];
}

export async function createAssignment(
  data: CreateAssignmentBody
): Promise<Assignment> {
  return apiFetch<Assignment>("/api/v1/assignments", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAssignment(
  id: string,
  data: UpdateAssignmentBody
): Promise<Assignment> {
  return apiFetch<Assignment>(`/api/v1/assignments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function updateMyAssignmentNotes(
  studentId: string,
  consultantNotes: string[]
): Promise<Assignment> {
  return apiFetch<Assignment>(`/api/v1/me/assignments/${studentId}`, {
    method: "PATCH",
    body: JSON.stringify({ consultantNotes }),
  });
}

export async function deleteAssignment(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/assignments/${id}`, {
    method: "DELETE",
  });
}

export async function permanentDeleteAssignment(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/assignments/${id}/permanent`, {
    method: "DELETE",
  });
}
