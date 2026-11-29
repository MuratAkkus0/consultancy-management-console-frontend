export type EntryType = "income" | "expense";

export interface KassenbuchEntry {
  id: string;
  type: EntryType;
  title: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  fileName: string | null;
  fileType: string | null;
  fileData?: string | null;
  createdAt: string;
  invoiceNumber?: string | null;
}

export interface KassenbuchSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  count: number;
}
