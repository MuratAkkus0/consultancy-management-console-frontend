import { apiFetch } from "./client";
import type { PaginatedResponse } from "./students";

export interface ApiAppointment {
  id: string;
  studentId: string;
  consultantId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  description?: string;
  appointmentType?: "online" | "face_to_face";
  meetingLink?: string;
  status: "upcoming" | "completed" | "cancelled";
  consultant?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentBody {
  studentId: string;
  title: string;
  scheduledAt: string;
  consultantId?: string;
  durationMinutes?: number;
  description?: string;
  appointmentType?: "online" | "face_to_face";
  meetingLink?: string;
}

export interface UpdateAppointmentBody {
  title?: string;
  scheduledAt?: string;
  durationMinutes?: number;
  description?: string;
  appointmentType?: "online" | "face_to_face";
  meetingLink?: string;
  status?: "upcoming" | "completed" | "cancelled";
}

export async function getAppointmentsPage(
  page = 1,
  limit = 20,
  filters?: {
    studentId?: string;
    consultantId?: string;
    from?: string;
    to?: string;
  }
): Promise<PaginatedResponse<ApiAppointment>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  if (filters?.studentId) params.set("studentId", filters.studentId);
  if (filters?.consultantId) params.set("consultantId", filters.consultantId);
  if (filters?.from) params.set("from", filters.from);
  if (filters?.to) params.set("to", filters.to);
  return apiFetch<PaginatedResponse<ApiAppointment>>(
    `/api/v1/appointments?${params.toString()}`
  );
}

export async function getAppointments(filters?: {
  studentId?: string;
  consultantId?: string;
  from?: string;
  to?: string;
}): Promise<ApiAppointment[]> {
  const params = new URLSearchParams({ limit: "100" });
  if (filters?.studentId) params.set("studentId", filters.studentId);
  if (filters?.consultantId) params.set("consultantId", filters.consultantId);
  if (filters?.from) params.set("from", filters.from);
  if (filters?.to) params.set("to", filters.to);
  const entries: ApiAppointment[] = [];
  for (let page = 1; page <= 100; page++) {
    params.set("page", String(page));
    const res = await apiFetch<ApiAppointment[] | PaginatedResponse<ApiAppointment>>(`/api/v1/appointments?${params}`);
    const batch = Array.isArray(res) ? res : res.data ?? [];
    entries.push(...batch);
    if (Array.isArray(res) || !res.pagination || entries.length >= res.pagination.total || batch.length === 0) break;
  }
  return entries;
}

export async function getAppointmentById(id: string): Promise<ApiAppointment> {
  return apiFetch<ApiAppointment>(`/api/v1/appointments/${id}`);
}

export async function createAppointment(data: CreateAppointmentBody): Promise<ApiAppointment> {
  return apiFetch<ApiAppointment>("/api/v1/appointments", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAppointment(
  id: string,
  data: UpdateAppointmentBody
): Promise<ApiAppointment> {
  return apiFetch<ApiAppointment>(`/api/v1/appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteAppointment(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/appointments/${id}`, {
    method: "DELETE",
  });
}

export async function getMyAppointments(
  page = 1,
  limit = 100,
  from?: string,
  to?: string
): Promise<ApiAppointment[]> {
  const params = new URLSearchParams({
    limit: String(Math.min(limit, 100)),
  });
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const entries: ApiAppointment[] = [];
  for (let currentPage = page; currentPage < page + 100; currentPage++) {
    params.set("page", String(currentPage));
    const res = await apiFetch<ApiAppointment[] | PaginatedResponse<ApiAppointment>>(`/api/v1/me/appointments?${params}`);
    const batch = Array.isArray(res) ? res : res.data ?? [];
    entries.push(...batch);
    if (Array.isArray(res) || !res.pagination || entries.length >= res.pagination.total || batch.length === 0) break;
  }
  return entries;
}
