import { apiFetch, ApiError } from "./client";
import { fetchAllPages, PAGE_SIZE } from "./pagination";
import {
  toUploadTarget,
  uploadToStorage,
  type UploadFailure,
  type UploadResponseFields,
} from "./upload";
import type { EntryType, KassenbuchEntry } from "@/types/kassenbuch";

const BASE = "/api/v1/invoices";
// Same language as the other messages this module throws.
const UPLOAD_FAILURE_MESSAGES: Record<UploadFailure, string> = {
  tooLarge: "PDF en fazla 10 MB olabilir.",
  rejected: "PDF yüklenemedi: dosya reddedildi. Lütfen geçerli bir PDF ile tekrar deneyin.",
  failed: "PDF yüklenemedi. Lütfen tekrar deneyin.",
};
const CURRENCY_CODES: Record<string, string> = { "€": "EUR", "₺": "TRY", "$": "USD", "£": "GBP" };
const CURRENCY_SYMBOLS: Record<string, string> = { EUR: "€", TRY: "₺", USD: "$", GBP: "£" };

export interface ApiInvoice {
  id: string;
  type: EntryType;
  title: string;
  description: string | null;
  invoiceNumber: string | null;
  amount: string;
  currency: string;
  invoiceDate: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadStatus: "pending" | "uploaded";
  createdAt: string;
}

interface InvoiceList {
  data: ApiInvoice[];
  pagination: { page: number; limit: number; total: number };
  summary: { currency: string; incomeTotal: string; expenseTotal: string }[];
}

function berlinDate(isoDate: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(isoDate));
}

export function toKassenbuchEntry(invoice: ApiInvoice): KassenbuchEntry {
  return {
    id: invoice.id,
    type: invoice.type,
    title: invoice.title,
    description: invoice.description ?? "",
    invoiceNumber: invoice.invoiceNumber,
    amount: Number(invoice.amount),
    currency: CURRENCY_SYMBOLS[invoice.currency] ?? invoice.currency,
    date: berlinDate(invoice.invoiceDate),
    fileName: invoice.fileName,
    fileType: invoice.mimeType,
    createdAt: invoice.createdAt,
  };
}

export async function getKassenbuchEntries(): Promise<KassenbuchEntry[]> {
  // Bounded walk: stops on an empty or short page, at the total, or at MAX_PAGES.
  const invoices = await fetchAllPages(
    (page, limit) => apiFetch<InvoiceList>(`${BASE}?page=${page}&limit=${limit}`),
    { limit: PAGE_SIZE }
  );
  return invoices.map(toKassenbuchEntry);
}

export async function createKassenbuchEntry(input: {
  type: EntryType;
  title: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  file: Blob | null;
  fileName?: string | null;
  clientId: string;
  invoiceNumber?: string;
}): Promise<KassenbuchEntry> {
  if (!input.file) throw new Error("PDF document required");
  let pdf = input.file;
  if (pdf.type === "image/png" || pdf.type === "image/jpeg") {
    const bitmap = await createImageBitmap(pdf);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
      const { default: JsPDF } = await import("jspdf");
      const documentPdf = new JsPDF({ unit: "mm", format: "a4" });
      const width = 190;
      const height = bitmap.height * width / bitmap.width;
      const scale = Math.min(1, 277 / height);
      documentPdf.addImage(canvas.toDataURL("image/jpeg", 0.85), "JPEG", 10, 10, width * scale, height * scale);
      pdf = documentPdf.output("blob");
    } finally {
      bitmap.close();
    }
  }
  if (pdf.type !== "application/pdf" || pdf.size > 10 * 1024 * 1024) throw new Error("PDF must be at most 10 MB");
  const invoiceNumber = input.invoiceNumber?.trim() || null;
  if (input.type === "income" && !invoiceNumber) throw new Error("Invoice number required for income");
  const baseName = input.fileName || "beleg.pdf";
  const fileName = /\.pdf$/i.test(baseName) ? baseName : `${baseName.replace(/\.[^.]+$/, "")}.pdf`;
  const { invoice, ...uploadFields } = await apiFetch<
    { invoice: ApiInvoice } & UploadResponseFields
  >(BASE, {
    method: "POST",
    body: JSON.stringify({
      type: input.type,
      title: input.title,
      description: input.description || null,
      invoiceNumber,
      amount: input.amount,
      currency: CURRENCY_CODES[input.currency] ?? input.currency,
      invoiceDate: `${input.date}T12:00:00.000Z`,
      fileName,
      mimeType: "application/pdf",
      sizeBytes: pdf.size,
    }),
  });
  const upload = await uploadToStorage(
    toUploadTarget(uploadFields),
    pdf,
    fileName
  );
  if (!upload.ok) {
    throw new ApiError(upload.status, UPLOAD_FAILURE_MESSAGES[upload.reason]);
  }
  const confirmed = await apiFetch<ApiInvoice>(`${BASE}/${encodeURIComponent(invoice.id)}/confirm`, { method: "POST" });
  return toKassenbuchEntry(confirmed);
}

// File recovery (AKK-302): replaces the damaged (409) or missing (404) PDF of a
// confirmed invoice without touching its number, amounts or dates. The backend
// stores the replacement under a new key and keeps the old object (GoBD).
// Errors are ApiErrors: 409 file intact / concurrent recovery, 404 invoice
// gone, 422 uploaded file does not match the declared size/type.
export async function recoverKassenbuchFile(
  id: string,
  file: Blob,
  fileName: string
): Promise<KassenbuchEntry> {
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) {
    throw new Error("PDF must be at most 10 MB");
  }
  const baseName = fileName.trim() || "beleg.pdf";
  const name = /\.pdf$/i.test(baseName) ? baseName : `${baseName.replace(/\.[^.]+$/, "")}.pdf`;
  const path = `${BASE}/${encodeURIComponent(id)}/file`;
  const { recoveryId, ...uploadFields } = await apiFetch<{ recoveryId: string } & UploadResponseFields>(path, {
    method: "POST",
    body: JSON.stringify({ fileName: name, mimeType: "application/pdf", sizeBytes: file.size }),
  });
  const upload = await uploadToStorage(toUploadTarget(uploadFields), file, name);
  if (!upload.ok) {
    throw new ApiError(upload.status, UPLOAD_FAILURE_MESSAGES[upload.reason]);
  }
  const confirmed = await apiFetch<ApiInvoice>(`${path}/confirm`, {
    method: "POST",
    body: JSON.stringify({ recoveryId }),
  });
  return toKassenbuchEntry(confirmed);
}

export async function deleteKassenbuchEntry(id: string): Promise<void> {
  await apiFetch<ApiInvoice>(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function getKassenbuchFileUrl(id: string): Promise<string> {
  const result = await apiFetch<{ url: string }>(`${BASE}/${encodeURIComponent(id)}/download-url`);
  return result.url;
}
