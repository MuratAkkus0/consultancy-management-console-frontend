import { apiFetch } from "./client";

export interface DocumentType {
  id: string;
  name: string;
}

export interface ApiDocumentType {
  id: string;
  code: string;
  name: string;
}

export type ApprovalState = "approved" | "rejected" | "pending";

export function approvalStateOf(
  d: { status?: string; reviewStatus?: string } | null | undefined
): ApprovalState {
  if (!d) return "pending";
  if (d.reviewStatus === "accepted") return "approved";
  if (d.reviewStatus === "rejected") return "rejected";
  return "pending";
}

export function isAdminOnlyDocumentType(
  type: { name?: string } | null | undefined
): boolean {
  return (type?.name ?? "").toLowerCase().startsWith("sozlesme:");
}

export interface ApiDocument {
  id: string;
  studentId: string;
  documentTypeId: string;
  status: string;
  reviewStatus: string;
  documentName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
  documentType: ApiDocumentType;
}

export interface GetMyDocumentsResponse {
  data: ApiDocument[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface DownloadUrlResponse {
  url: string;
}

export async function getDocumentTypes(): Promise<ApiDocumentType[]> {
  return apiFetch<ApiDocumentType[]>("/api/v1/document-types");
}

export interface RequireDocumentBody {
  studentId: string;
  documentTypeId: string;
  note?: string;
}

export async function requireDocumentForStudent(
  body: RequireDocumentBody
): Promise<void> {
  return apiFetch<void>("/api/v1/required-documents", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface ApiRequiredDocument {
  id: string;
  studentId: string;
  documentTypeId: string;
  note?: string;
  fulfilled: boolean;
  documentType?: ApiDocumentType;
  createdAt?: string;
  updatedAt?: string;
}

export async function getRequiredDocuments(
  studentId: string
): Promise<ApiRequiredDocument[]> {
  const res = await apiFetch<
    ApiRequiredDocument[] | { data: ApiRequiredDocument[] }
  >(`/api/v1/required-documents?studentId=${encodeURIComponent(studentId)}`);
  return Array.isArray(res) ? res : res.data ?? [];
}

export async function getMyRequiredDocuments(): Promise<ApiRequiredDocument[]> {
  const res = await apiFetch<
    ApiRequiredDocument[] | { data: ApiRequiredDocument[] }
  >("/api/v1/me/required-documents");
  return Array.isArray(res) ? res : res.data ?? [];
}

export async function getStudentDocuments(
  studentId: string
): Promise<ApiDocument[]> {
  const res = await apiFetch<{
    data: ApiDocument[];
    pagination?: unknown;
  }>(`/api/v1/documents?studentId=${encodeURIComponent(studentId)}&limit=100`);
  return Array.isArray(res) ? res : res.data ?? [];
}

export async function getAllStudentDocuments(studentId: string): Promise<ApiDocument[]> {
  const documents: ApiDocument[] = [];
  const seen = new Set<string>();
  for (let page = 1; page <= 100; page++) {
    const res = await apiFetch<ApiDocument[] | {
      data: ApiDocument[];
      pagination?: { page?: number; limit?: number; total?: number };
    }>(`/api/v1/documents?studentId=${encodeURIComponent(studentId)}&page=${page}&limit=100`);
    const batch = Array.isArray(res) ? res : res.data ?? [];
    const fresh = batch.filter((document) => !seen.has(document.id));
    fresh.forEach((document) => seen.add(document.id));
    documents.push(...fresh);
    if (fresh.length === 0) break;
    const total = Array.isArray(res) ? undefined : res.pagination?.total;
    if (batch.length === 0 || (total != null
      ? documents.length >= total
      : batch.length < 100)) break;
  }
  return documents;
}

export async function getDocumentDownloadUrlForStudent(
  id: string
): Promise<DownloadUrlResponse> {
  return apiFetch<DownloadUrlResponse>(`/api/v1/documents/${id}/download-url`);
}

export async function reviewDocument(
  id: string,
  reviewStatus: "accepted" | "rejected" | "pending"
): Promise<void> {
  return apiFetch<void>(`/api/v1/documents/${id}/review`, {
    method: "PATCH",
    body: JSON.stringify({ reviewStatus }),
  });
}

export async function deleteDocumentForStudent(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/documents/${id}`, {
    method: "DELETE",
  });
}

export async function removeRequiredDocument(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/required-documents/${id}`, {
    method: "DELETE",
  });
}

export async function getMyDocuments(
  page = 1,
  limit = 20
): Promise<GetMyDocumentsResponse> {
  return apiFetch<GetMyDocumentsResponse>(
    `/api/v1/me/documents?page=${page}&limit=${limit}`
  );
}

export async function getDocumentDownloadUrl(
  id: string
): Promise<DownloadUrlResponse> {
  return apiFetch<DownloadUrlResponse>(
    `/api/v1/me/documents/${id}/download-url`
  );
}

export async function deleteMyDocument(id: string): Promise<void> {
  return apiFetch<void>(`/api/v1/me/documents/${id}`, {
    method: "DELETE",
  });
}

export interface CreateDocumentUploadBody {
  documentName: string;
  documentTypeId: string;
  mimeType: string;
  sizeBytes: number;
}

// Headers the backend signed into uploadUrl (Content-Type and the server-side
// encryption headers). The PUT must send exactly these or S3 rejects it.
export type UploadHeaders = Record<string, string>;

export interface CreateDocumentUploadResponse {
  id: string;
  uploadUrl: string;
  uploadHeaders: UploadHeaders;
}

export interface ConfirmDocumentUploadResponse {
  id: string;
  status: string;
}

export async function createDocumentUpload(
  body: CreateDocumentUploadBody
): Promise<CreateDocumentUploadResponse> {
  const res = await apiFetch<{
    document?: { id?: string };
    uploadUrl?: string;
    uploadHeaders?: UploadHeaders;
  }>("/api/v1/me/documents", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const id = res.document?.id ?? "";
  const uploadUrl = res.uploadUrl ?? "";
  return { id, uploadUrl, uploadHeaders: res.uploadHeaders ?? {} };
}

export async function uploadFileToUrl(
  uploadUrl: string,
  file: File,
  uploadHeaders: UploadHeaders = {}
): Promise<boolean> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: uploadHeaders,
    body: file,
  });
  return res.ok;
}

export async function confirmDocumentUpload(
  id: string
): Promise<ConfirmDocumentUploadResponse> {
  return apiFetch<ConfirmDocumentUploadResponse>(
    `/api/v1/me/documents/${id}/confirm`,
    {
      method: "POST",
      body: JSON.stringify({ reviewStatus: "pending" }),
    }
  );
}

export interface CreateConsultantDocumentBody {
  studentId: string;
  documentTypeId: string;
  documentName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface CreateConsultantDocumentResponse {
  document: ApiDocument;
  uploadUrl: string;
  uploadHeaders: UploadHeaders;
}

export async function createDocumentForStudent(
  body: CreateConsultantDocumentBody
): Promise<CreateConsultantDocumentResponse> {
  const res = await apiFetch<{
    document?: ApiDocument;
    uploadUrl?: string;
    uploadHeaders?: UploadHeaders;
  }>("/api/v1/documents", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return {
    document: res.document as ApiDocument,
    uploadUrl: res.uploadUrl ?? "",
    uploadHeaders: res.uploadHeaders ?? {},
  };
}

export async function confirmDocumentUploadForStudent(
  id: string
): Promise<ConfirmDocumentUploadResponse> {
  return apiFetch<ConfirmDocumentUploadResponse>(
    `/api/v1/documents/${id}/confirm`,
    {
      method: "POST",
      body: JSON.stringify({ reviewStatus: "pending" }),
    }
  );
}
