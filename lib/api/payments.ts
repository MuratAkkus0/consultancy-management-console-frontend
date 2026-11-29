import { apiFetch } from "./client";
import type { PaginatedResponse } from "./students";
import type { ApiPayment, CreatePaymentBody, UpdatePaymentBody } from "@/types/crm";

export async function getPayments(
  page = 1,
  limit = 20,
  studentId?: string,
  sortBy?: "paidAt" | "amount" | "createdAt",
  order?: "asc" | "desc",
  status?: "pending" | "paid"
): Promise<PaginatedResponse<ApiPayment>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  if (studentId) params.set("studentId", studentId);
  if (sortBy) params.set("sortBy", sortBy);
  if (order) params.set("order", order);
  if (status) params.set("status", status);
  return apiFetch<PaginatedResponse<ApiPayment>>(`/api/v1/payments?${params}`);
}

export async function getPaymentById(id: string): Promise<ApiPayment> {
  return apiFetch<ApiPayment>(`/api/v1/payments/${id}`);
}

export async function createPayment(data: CreatePaymentBody): Promise<ApiPayment> {
  return apiFetch<ApiPayment>("/api/v1/payments", {
    method: "POST",
    body: JSON.stringify({ currency: "EUR", ...data }),
  });
}

export async function updatePayment(
  id: string,
  data: UpdatePaymentBody
): Promise<ApiPayment> {
  return apiFetch<ApiPayment>(`/api/v1/payments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deletePayment(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/payments/${id}`, {
    method: "DELETE",
  });
}

export async function getRevenue(
  period?: "month" | "year",
  year?: number
): Promise<{ data: { period: string; totalRevenue: number; paymentCount: number }[] }> {
  const params = new URLSearchParams();
  if (period) params.set("period", period);
  if (year) params.set("year", String(year));
  const qs = params.toString();
  return apiFetch(`/api/v1/payments/revenue${qs ? `?${qs}` : ""}`);
}

export async function getMyPayments(
  page = 1,
  limit = 20,
  sortBy?: "paidAt" | "amount" | "createdAt",
  order?: "asc" | "desc"
): Promise<PaginatedResponse<ApiPayment>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(Math.min(limit, 100)),
  });
  if (sortBy) params.set("sortBy", sortBy);
  if (order) params.set("order", order);
  return apiFetch<PaginatedResponse<ApiPayment>>(`/api/v1/me/payments?${params}`);
}
