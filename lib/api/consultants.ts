import { apiFetch } from "./client";
import type { PaginatedResponse } from "./students";

export interface ConsultantUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
}

export interface ConsultantProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  maxActiveStudents?: number;
  isActive?: boolean;
  bio?: string;
  yearsOfExperience?: number;
  specializations?: string[];
  languagesSpoken?: string[];
  education?: string;
  certifications?: Array<{
    name: string;
    description?: string;
    certifyingAuthority?: string;
    dateOfIssuance?: string;
  }>;
  isAvailable?: boolean;
  user?: ConsultantUser;
  /** Nested profile in GET /api/v1/consultants (the list returns users). */
  consultantProfile?: { canManageContent?: boolean } | null;
}

export interface CreateConsultantBody {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  maxActiveStudents?: number;
}

export interface UpdateConsultantBody {
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    image?: string;
    birthDate?: string;
    gender?: string;
    preferredLanguage?: string;
  };
  consultantProfile?: {
    maxActiveStudents?: number;
    bio?: string;
    yearsOfExperience?: number;
    specializations?: string[];
    languagesSpoken?: string[];
    education?: string;
    certifications?: Array<{
      name: string;
      description?: string;
      certifyingAuthority?: string;
      dateOfIssuance?: string;
    }>;
    isAvailable?: boolean;
  };
}

export async function getConsultants(
  page = 1,
  limit = 20
): Promise<PaginatedResponse<ConsultantProfile>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetch<PaginatedResponse<ConsultantProfile>>(
    `/api/v1/consultants?${params}`
  );
}

export async function getConsultantById(id: string): Promise<ConsultantProfile> {
  return apiFetch<ConsultantProfile>(`/api/v1/consultants/${id}`);
}

export async function createConsultant(
  data: CreateConsultantBody
): Promise<ConsultantProfile> {
  return apiFetch<ConsultantProfile>("/api/v1/consultants", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateConsultant(
  id: string,
  data: UpdateConsultantBody
): Promise<ConsultantProfile> {
  return apiFetch<ConsultantProfile>(`/api/v1/consultants/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteConsultant(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/consultants/${id}`, {
    method: "DELETE",
  });
}

export async function permanentDeleteConsultant(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/consultants/${id}/permanent`, {
    method: "DELETE",
  });
}

export async function deactivateConsultant(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/consultants/${id}/deactivate`, {
    method: "POST",
  });
}

export async function activateConsultant(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/consultants/${id}/activate`, {
    method: "POST",
  });
}
