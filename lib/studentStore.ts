"use client";

import type { StudentData } from "@/types/advisor";
import type { Document } from "@/types/crm";
import { getAllStudentData } from "./advisorStore";

export function getMyStudentData(): StudentData | null {
  const all = getAllStudentData();
  return all[0] ?? null;
}

export function getStudentUpdates(): Record<string, string> {
  const data = getMyStudentData();
  if (!data) return {};
  return {
    applications: data.lastUpdated,
    documents: data.lastUpdated,
    appointments: data.lastUpdated,
    payments: data.lastUpdated,
  };
}

export function uploadDocument(studentId: string, docId: number, file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const all = getAllStudentData();
    const s = all.find((s) => s.id === studentId);
    if (!s) {
      resolve(false);
      return;
    }
    const doc = s.documents.find((d) => d.id === docId);
    if (!doc) {
      resolve(false);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      try {
        const key = `edudanisman_doc_${studentId}_${docId}`;
        localStorage.setItem(
          key,
          JSON.stringify({
            fileName: file.name,
            fileType: file.type,
            data: base64,
            uploadedAt: new Date().toISOString(),
          })
        );
        doc.fileName = file.name;
        doc.uploadDate = new Date().toLocaleDateString("tr-TR");
        doc.status = "pending";
      } catch {
        doc.fileName = file.name;
        doc.uploadDate = new Date().toLocaleDateString("tr-TR");
        doc.status = "pending";
      }
      resolve(true);
    };
    reader.onerror = () => resolve(false);
    reader.readAsDataURL(file);
  });
}
