import { apiFetch } from "./client";
import type { PaginatedResponse } from "./students";

export interface ApiApplication {
  id: string;
  studentId: string;
  consultantId: string;
  title: string;
  status: "applied" | "accepted" | "rejected";
  universityName?: string;
  targetProgram?: string;
  monthlySalary?: number;
  websiteLink?: string;
  targetCity?: string;
  targetState?: string;
  programStartDate?: string;
  programEndDate?: string;
  consultantNotes?: string;
  consultant?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  student?: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationBody {
  studentId: string;
  title: string;
  consultantId?: string;
  status?: "applied" | "accepted" | "rejected";
  universityName?: string;
  targetProgram?: string;
  monthlySalary?: number;
  websiteLink?: string;
  targetCity?: string;
  targetState?: string;
  programStartDate?: string;
  programEndDate?: string;
}

export interface UpdateApplicationBody {
  title?: string;
  status?: "applied" | "accepted" | "rejected";
  universityName?: string;
  targetProgram?: string;
  monthlySalary?: number;
  websiteLink?: string;
  targetCity?: string;
  targetState?: string;
  programStartDate?: string;
  programEndDate?: string;
  consultantNotes?: string;
}

export async function getApplicationsPage(
  page = 1,
  limit = 20,
  filters?: {
    studentId?: string;
    consultantId?: string;
    status?: string;
  }
): Promise<PaginatedResponse<ApiApplication>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  if (filters?.studentId) params.set("studentId", filters.studentId);
  if (filters?.consultantId) params.set("consultantId", filters.consultantId);
  if (filters?.status) params.set("status", filters.status);
  return apiFetch<PaginatedResponse<ApiApplication>>(
    `/api/v1/applications?${params.toString()}`
  );
}

export async function getApplications(filters?: {
  studentId?: string;
  consultantId?: string;
  status?: string;
}): Promise<ApiApplication[]> {
  const params = new URLSearchParams({ limit: "100" });
  if (filters?.studentId) params.set("studentId", filters.studentId);
  if (filters?.consultantId) params.set("consultantId", filters.consultantId);
  if (filters?.status) params.set("status", filters.status);
  const entries: ApiApplication[] = [];
  for (let page = 1; page <= 100; page++) {
    params.set("page", String(page));
    const res = await apiFetch<ApiApplication[] | PaginatedResponse<ApiApplication>>(`/api/v1/applications?${params}`);
    const batch = Array.isArray(res) ? res : res.data ?? [];
    entries.push(...batch);
    if (Array.isArray(res) || !res.pagination || entries.length >= res.pagination.total || batch.length === 0) break;
  }
  return entries;
}

export async function getApplicationById(id: string): Promise<ApiApplication> {
  return apiFetch<ApiApplication>(`/api/v1/applications/${id}`);
}

export async function getMyApplications(
  page = 1,
  limit = 20
): Promise<PaginatedResponse<ApiApplication>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  return apiFetch<PaginatedResponse<ApiApplication>>(
    `/api/v1/me/applications?${params}`
  );
}

export async function getAllMyApplications(): Promise<ApiApplication[]> {
  const entries: ApiApplication[] = [];
  for (let page = 1; page <= 100; page++) {
    const res = await getMyApplications(page, 100);
    entries.push(...res.data);
    if (!res.pagination || entries.length >= res.pagination.total || res.data.length === 0) break;
  }
  return entries;
}

export async function createApplication(data: CreateApplicationBody): Promise<ApiApplication> {
  return apiFetch<ApiApplication>("/api/v1/applications", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateApplication(
  id: string,
  data: UpdateApplicationBody
): Promise<ApiApplication> {
  return apiFetch<ApiApplication>(`/api/v1/applications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteApplication(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/applications/${id}`, {
    method: "DELETE",
  });
}
