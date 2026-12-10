import { apiFetch } from "./client";

export type StorageState = "ok" | "degraded" | "revoked";

// Mirrors GET /api/v1/admin/storage-status. State and counts only: the API
// never returns a bucket name, ARN or account id, and neither does the UI.
export interface StorageStatus {
  mode: "own" | "firm";
  state: StorageState;
  reason: string | null;
  since: string;
  pendingDeletions: number;
}

export function getStorageStatus(): Promise<StorageStatus> {
  return apiFetch<StorageStatus>("/api/v1/admin/storage-status");
}
