import {
  addEntry,
  deleteEntry,
  downloadFile,
  getAllEntries,
  getAvailableMonths,
  getAvailableYears,
  getFilteredEntries,
  getMonthlySummary,
} from "./kassenbuchStore";
import type { KassenbuchEntry } from "@/types/kassenbuch";

const KEY = "kassenbuch_entries";

const entry = (id: string, date: string, type: "income" | "expense", amount: number): KassenbuchEntry => ({
  id,
  type,
  title: id,
  description: "",
  amount,
  currency: "€",
  date,
  fileName: null,
  fileType: null,
  fileData: null,
  createdAt: date,
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    KEY,
    JSON.stringify([
      entry("a", "2025-12-20", "income", 100),
      entry("b", "2026-01-05", "expense", 30),
      entry("c", "2026-01-15", "income", 200),
      entry("d", "2026-03-01", "expense", 50),
    ])
  );
});

it("returns entries newest first", () => {
  expect(getAllEntries().map((e) => e.id)).toEqual(["d", "c", "b", "a"]);
});

it("returns an empty list for missing or corrupt storage", () => {
  localStorage.setItem(KEY, "{not json");
  expect(getAllEntries()).toEqual([]);
  localStorage.removeItem(KEY);
  expect(getAllEntries()).toEqual([]);
});

it("filters by year and an unpadded month", () => {
  expect(getFilteredEntries("2026").map((e) => e.id)).toEqual(["d", "c", "b"]);
  expect(getFilteredEntries("2026", "1").map((e) => e.id)).toEqual(["c", "b"]);
});

it("lists years (always including the current one) and months, newest first", () => {
  const current = String(new Date().getFullYear());
  expect(getAvailableYears()).toEqual([...new Set(["2026", "2025", current])].sort().reverse());
  expect(getAvailableMonths("2026")).toEqual(["03", "01"]);
});

it("sums income and expense for a month", () => {
  expect(getMonthlySummary("2026", "01")).toMatchObject({ totalIncome: 200, totalExpense: 30, balance: 170 });
  expect(getMonthlySummary("2026")).toMatchObject({ totalIncome: 200, totalExpense: 80, balance: 120 });
});

it("adds an entry without a file and deletes it again", async () => {
  const added = await addEntry({ type: "income", title: "t", description: "d", amount: 5, currency: "€", date: "2026-04-01" });
  expect(added).toMatchObject({ title: "t", fileName: null, fileData: null });
  expect(getAllEntries()[0].id).toBe(added.id);

  deleteEntry(added.id);
  expect(getAllEntries().some((e) => e.id === added.id)).toBe(false);
});

it("stores an attached file as a data URL", async () => {
  const file = new File(["%PDF"], "r.pdf", { type: "application/pdf" });
  const added = await addEntry({ type: "expense", title: "t", description: "", amount: 1, currency: "€", date: "2026-04-02", file });
  expect(added.fileName).toBe("r.pdf");
  expect(added.fileType).toBe("application/pdf");
  expect(added.fileData).toMatch(/^data:application\/pdf;base64,/);
});

it("downloads a stored file through a temporary link and ignores entries without one", () => {
  const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  downloadFile({ ...entry("x", "2026-01-01", "income", 1), fileName: "r.pdf", fileData: "data:application/pdf;base64,AA==" });
  downloadFile(entry("y", "2026-01-01", "income", 1));
  expect(click).toHaveBeenCalledTimes(1);
  expect(document.querySelector("a")).toBeNull();
  click.mockRestore();
});
