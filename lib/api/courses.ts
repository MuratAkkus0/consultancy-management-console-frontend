import { apiFetch } from "./client";
import type { PaginatedResponse } from "./students";
import type { ApiCourse, CreateCourseBody, UpdateCourseBody } from "@/types/crm";

export async function getCourses(
  page = 1,
  limit = 20,
  consultantId?: string
): Promise<PaginatedResponse<ApiCourse>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  if (consultantId) params.set("consultantId", consultantId);
  return apiFetch<PaginatedResponse<ApiCourse>>(`/api/v1/courses?${params}`);
}

export async function getCourseById(id: string): Promise<ApiCourse> {
  return apiFetch<ApiCourse>(`/api/v1/courses/${id}`);
}

export async function createCourse(data: CreateCourseBody): Promise<ApiCourse> {
  return apiFetch<ApiCourse>("/api/v1/courses", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCourse(
  id: string,
  data: UpdateCourseBody
): Promise<ApiCourse> {
  return apiFetch<ApiCourse>(`/api/v1/courses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCourse(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/courses/${id}`, {
    method: "DELETE",
  });
}

export async function permanentDeleteCourse(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/courses/${id}/permanent`, {
    method: "DELETE",
  });
}

export async function enrollStudent(
  courseId: string,
  studentId: string
): Promise<void> {
  return apiFetch<void>(`/api/v1/courses/${courseId}/enrollments`, {
    method: "POST",
    body: JSON.stringify({ studentId }),
  });
}

export async function unenrollStudent(
  courseId: string,
  studentId: string
): Promise<void> {
  return apiFetch<void>(
    `/api/v1/courses/${courseId}/enrollments/${studentId}`,
    { method: "DELETE" }
  );
}

export async function getMyCourses(
  page = 1,
  limit = 20
): Promise<PaginatedResponse<ApiCourse>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  return apiFetch<PaginatedResponse<ApiCourse>>(`/api/v1/me/courses?${params}`);
}
