import type { KassenbuchEntry, EntryType } from "@/types/kassenbuch";

const STORAGE_KEY = "kassenbuch_entries";

function loadEntries(): KassenbuchEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as KassenbuchEntry[];
  } catch { /* ignore */ }
  return [];
}

function saveEntries(entries: KassenbuchEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function getAllEntries(): KassenbuchEntry[] {
  return loadEntries().sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getFilteredEntries(year: string, month?: string): KassenbuchEntry[] {
  return getAllEntries().filter((e) => {
    const d = e.date.split("-");
    if (d[0] !== year) return false;
    if (month && d[1] !== month.padStart(2, "0")) return false;
    return true;
  });
}

export function getAvailableYears(): string[] {
  const entries = getAllEntries();
  const years = new Set(entries.map((e) => e.date.split("-")[0]));
  const currentYear = new Date().getFullYear().toString();
  if (!years.has(currentYear)) years.add(currentYear);
  return Array.from(years).sort().reverse();
}

export function getAvailableMonths(year: string): string[] {
  const entries = getAllEntries().filter((e) => e.date.startsWith(year));
  const months = new Set(entries.map((e) => e.date.split("-")[1]));
  return Array.from(months).sort().reverse();
}

export function addEntry(entry: {
  type: EntryType;
  title: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  file?: File | null;
}): Promise<KassenbuchEntry> {
  return new Promise((resolve) => {
    const entries = loadEntries();
    const id = Date.now().toString();

    if (entry.file) {
      const reader = new FileReader();
      reader.onload = () => {
        const newEntry: KassenbuchEntry = {
          id,
          type: entry.type,
          title: entry.title,
          description: entry.description,
          amount: entry.amount,
          currency: entry.currency,
          date: entry.date,
          fileName: entry.file!.name,
          fileType: entry.file!.type,
          fileData: reader.result as string,
          createdAt: new Date().toISOString(),
        };
        entries.push(newEntry);
        saveEntries(entries);
        resolve(newEntry);
      };
      reader.readAsDataURL(entry.file);
    } else {
      const newEntry: KassenbuchEntry = {
        id,
        type: entry.type,
        title: entry.title,
        description: entry.description,
        amount: entry.amount,
        currency: entry.currency,
        date: entry.date,
        fileName: null,
        fileType: null,
        fileData: null,
        createdAt: new Date().toISOString(),
      };
      entries.push(newEntry);
      saveEntries(entries);
      resolve(newEntry);
    }
  });
}

export function deleteEntry(id: string): void {
  const entries = loadEntries().filter((e) => e.id !== id);
  saveEntries(entries);
}

export function downloadFile(entry: KassenbuchEntry): void {
  if (!entry.fileData || !entry.fileName) return;
  const a = document.createElement("a");
  a.href = entry.fileData;
  a.download = entry.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function getMonthlySummary(year: string, month?: string): {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  entries: KassenbuchEntry[];
} {
  const entries = getFilteredEntries(year, month);
  const totalIncome = entries
    .filter((e) => e.type === "income")
    .reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries
    .filter((e) => e.type === "expense")
    .reduce((s, e) => s + e.amount, 0);
  return { totalIncome, totalExpense, balance: totalIncome - totalExpense, entries };
}
