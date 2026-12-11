import { apiFetch } from "./client";

// Retention (AKK-813). Mirrors /api/v1/admin/retention and the case endpoints
// of /api/v1/students. Counts and ids only; no document content.

export interface RetentionSettings {
  documentsAfterCaseClosedDays: number | null;
  accountDataAfterCaseClosedDays: number | null;
  inactivityMonths: number | null;
  firstRunAt: string | null;
  updatedAt: string;
}

export type RetentionSettingsPatch = {
  documentsAfterCaseClosedDays?: number | null;
  accountDataAfterCaseClosedDays?: number | null;
  inactivityMonths?: number | null;
  // Needed when a value is set to null (switches that purge off).
  confirmDisable?: boolean;
};

export interface RetentionUpcomingEntry {
  studentId: string;
  firstName: string;
  lastName: string;
  documentsPurgeAt: string | null;
  accountDataPurgeAt: string | null;
}

export interface RetentionRunReport {
  dryRun: boolean;
  firstRunDryRun: boolean;
  accounts: { due: number; purged: number };
  documents: { due: number; purged: number; s3KeysQueued: number };
  inactivity: { notified: number; autoClosed: number; reset: number };
}

export interface RetentionRun {
  id: string;
  at: string;
  payload: RetentionRunReport;
}

export interface CaseState {
  studentId: string;
  caseClosedAt: string | null;
  caseClosedBy: string | null;
  retentionHoldUntil: string | null;
  documentsPurgedAt: string | null;
}

const base = "/api/v1/admin/retention";

export const getRetentionSettings = () =>
  apiFetch<RetentionSettings>(`${base}/settings`);

export const updateRetentionSettings = (patch: RetentionSettingsPatch) =>
  apiFetch<RetentionSettings>(`${base}/settings`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });

export const getRetentionUpcoming = () =>
  apiFetch<{ data: RetentionUpcomingEntry[] }>(`${base}/upcoming`);

export const getRetentionStatus = () =>
  apiFetch<{ settings: RetentionSettings; runs: RetentionRun[] }>(
    `${base}/status`
  );

export const closeCase = (studentId: string) =>
  apiFetch<CaseState>(`/api/v1/students/${studentId}/close-case`, {
    method: "POST",
  });

export const reopenCase = (studentId: string) =>
  apiFetch<CaseState>(`/api/v1/students/${studentId}/reopen-case`, {
    method: "POST",
  });

export const keepCaseOpen = (studentId: string) =>
  apiFetch<CaseState>(`/api/v1/students/${studentId}/keep-open`, {
    method: "POST",
  });

export const setRetentionHold = (studentId: string, until: string | null) =>
  apiFetch<CaseState>(`/api/v1/students/${studentId}/retention-hold`, {
    method: "PUT",
    body: JSON.stringify({ until }),
  });
