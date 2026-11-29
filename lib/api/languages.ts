import { apiFetch } from "./client";

export interface LanguageOption {
  id: string;
  name: string;
}

export async function getLanguages(): Promise<LanguageOption[]> {
  return apiFetch<LanguageOption[]>("/api/v1/languages");
}