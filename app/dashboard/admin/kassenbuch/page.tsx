"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useLocale, useTranslations } from "@/i18n/client";
import { useSession } from "@/lib/auth-client";
import {
  Plus,
  Download,
  Trash2,
  FileText,
  Image as ImageIcon,
  X,
  ArrowUpFromLine,
  ArrowDownFromLine,
  Receipt,
  Filter,
} from "lucide-react";
import {
  getKassenbuchEntries,
  createKassenbuchEntry,
  deleteKassenbuchEntry,
  getKassenbuchFileUrl,
} from "@/lib/api/kassenbuch";
import InvoiceFileRecoveryDialog, { useRecoveryLabels } from "./InvoiceFileRecoveryDialog";
import { ApiError, isRejectedUploadError, isStoredFileChangedError } from "@/lib/api/client";
import { getFormErrorSummary, type FormErrorTranslator } from "@/lib/formErrors";
import {
  isPendingEntry,
  listPendingEntries,
  migrateLegacyEntries,
  removePendingEntry,
  savePendingEntry,
} from "@/lib/kassenbuchOffline";
import type { KassenbuchEntry, EntryType } from "@/types/kassenbuch";
import PageTitle from "@/app/dashboard/_component/PageTitle";

const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ARCHIVE_SIZE = 250 * 1024 * 1024;

const archiveText = {
  tr: { button: "Belgeleri ZIP indir", working: "Belgeler hazırlanıyor", empty: "Seçilen dönemde indirilecek belge yok.", large: "Seçilen belgeler 250 MB sınırını aşıyor. Daha kısa bir dönem seçin.", failed: "Belgeler indirilemedi. Dosya erişimini kontrol edin." },
  en: { button: "Download documents ZIP", working: "Preparing documents", empty: "No documents to download for this period.", large: "Documents exceed 250 MB. Choose a shorter period.", failed: "Could not download the documents. Check file access." },
  de: { button: "Belege als ZIP laden", working: "Belege werden vorbereitet", empty: "Für diesen Zeitraum gibt es keine Belege.", large: "Die Belege überschreiten 250 MB. Wählen Sie einen kürzeren Zeitraum.", failed: "Belege konnten nicht geladen werden. Prüfen Sie den Dateizugriff." },
} as const;

const offlineText = {
  tr: { pending: "kayıt bu cihazda saklı. Sunucu hazır olduğunda bu ekran açıkken veya yeniden açıldığında otomatik yüklenecek.", syncing: "Yerel kayıtlar sunucuya yükleniyor...", badge: "Bu cihazda", retry: "Şimdi eşitle" },
  en: { pending: "records are stored on this device. They will upload automatically when the server is ready and this page is open or reopened.", syncing: "Uploading local records...", badge: "On this device", retry: "Sync now" },
  de: { pending: "Einträge sind auf diesem Gerät gespeichert. Sie werden hochgeladen, sobald der Server bereit ist und diese Seite geöffnet ist oder erneut geöffnet wird.", syncing: "Lokale Einträge werden hochgeladen...", badge: "Auf diesem Gerät", retry: "Jetzt synchronisieren" },
} as const;

const invoiceText = {
  tr: { number: "Rechnung numarası", addNumber: "Numara ekle", required: "Gelir için zorunlu; gider için isteğe bağlı.", duplicate: "Bu Rechnung numarası başka bir kayıtta kullanılıyor.", pdf: "Yalnızca PDF, en fazla 10 MB." },
  en: { number: "Invoice number", addNumber: "Add number", required: "Required for income; optional for expense.", duplicate: "This invoice number is already used by another entry.", pdf: "PDF only, up to 10 MB." },
  de: { number: "Rechnungsnummer", addNumber: "Nummer ergänzen", required: "Bei Einnahmen erforderlich, bei Ausgaben optional.", duplicate: "Diese Rechnungsnummer wird bereits verwendet.", pdf: "Nur PDF, maximal 10 MB." },
} as const;

function safeArchiveName(entry: KassenbuchEntry, index: number): string {
  const name = (entry.fileName || "beleg").replace(/[\\/<>:"|?*\x00-\x1f]/g, "_").replace(/^\.+/, "_").slice(0, 120);
  return `${String(index + 1).padStart(3, "0")}_${entry.date}_${entry.type}_${name}`;
}

interface ApiMessageOptions {
  t?: FormErrorTranslator;
  /** Field path → visible label, to name the fields the API rejected. */
  labels?: Record<string, string>;
}

function apiMessage(reason: unknown, options: ApiMessageOptions = {}): string {
  if (reason instanceof ApiError) {
    // Current backends send per-field errors: list each with its label.
    if (reason.fieldErrors?.length) return getFormErrorSummary(reason, { ...options, fallback: reason.message });
    if (reason.status === 400 && Array.isArray(reason.issues)) {
      const details = reason.issues.filter((issue): issue is { message: string } =>
        !!issue && typeof issue === "object" && "message" in issue && typeof issue.message === "string"
      ).map((issue) => issue.message);
      if (details.length) return details.join(" ");
    }
    // Never the bare "Validation failed" of old backends.
    return getFormErrorSummary(reason, { ...options, fallback: reason.message });
  }
  return reason instanceof Error ? reason.message : "Kassenbuch sunucusuna ulaşılamadı. İşlem tamamlanmadı.";
}

interface ReuploadNotice {
  kind: "changed" | "missing" | "rejected";
  message: string;
  entry: KassenbuchEntry;
}

function hasInvoiceNumber(entry: KassenbuchEntry): boolean {
  return !!entry.invoiceNumber?.trim();
}

// How a notice offers a new upload:
// - "recreate": the upload form, prefilled. After a 422 the backend deleted
//   the pending invoice, so its number is free again; an invoice without a
//   number can simply be created again (PR #12 / AKK-290 flow).
// - "recover": a numbered invoice keeps its number (numbers are unique, even
//   after deletion), so only its file is replaced through the recovery
//   endpoints (AKK-302), after a 409 (damaged) or 404 (missing) download.
function reuploadMode(notice: ReuploadNotice): "recreate" | "recover" {
  return notice.kind === "rejected" || !hasInvoiceNumber(notice.entry) ? "recreate" : "recover";
}

// download-url answers 404 for a confirmed invoice whose object is gone. Only
// a numbered, server-side invoice is offered the recovery for it; any other
// 404 keeps the generic error.
function isRecoverableMissingFile(reason: unknown, entry: KassenbuchEntry | undefined): entry is KassenbuchEntry {
  return reason instanceof ApiError && reason.status === 404 && !!entry && !isPendingEntry(entry) && hasInvoiceNumber(entry);
}

const emptyForm = {
  type: "income" as EntryType,
  title: "",
  description: "",
  invoiceNumber: "",
  amount: "",
  currency: "€",
  date: new Date().toISOString().split("T")[0],
};

export default function KassenbuchPage() {
  const t = useTranslations("kassenbuch");
  const documentT = useTranslations("documentPage");
  const tf = useTranslations("formErrors");
  const recoveryLabels = useRecoveryLabels();
  const { locale } = useLocale();
  const archiveLabels = archiveText[locale] ?? archiveText.tr;
  const offlineLabels = offlineText[locale] ?? offlineText.tr;
  const invoiceLabels = invoiceText[locale] ?? invoiceText.tr;
  const { data: session, isPending: sessionPending } = useSession();
  const isAdmin = !sessionPending && (session?.user as Record<string, unknown> | undefined)?.role === "admin";
  const ownerId = isAdmin ? session?.user.id : undefined;
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());
  const [filterMonth, setFilterMonth] = useState("");
  const [allEntries, setAllEntries] = useState<KassenbuchEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloadingArchive, setDownloadingArchive] = useState(false);
  const [archiveProgress, setArchiveProgress] = useState(0);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [editingPendingId, setEditingPendingId] = useState<string | null>(null);
  const [pendingInvoiceNumber, setPendingInvoiceNumber] = useState("");
  // Invoices whose file must be uploaded again: 409 on download ("changed")
  // or 422 on confirm ("rejected"). Keyed by entry id, one notice each.
  const [reuploadNotices, setReuploadNotices] = useState<ReuploadNotice[]>([]);
  const [reuploadSourceId, setReuploadSourceId] = useState<string | null>(null);
  const [recoveringEntry, setRecoveringEntry] = useState<KassenbuchEntry | null>(null);
  const addReuploadNotice = useCallback((notice: ReuploadNotice) => {
    setReuploadNotices((previous) => [...previous.filter((item) => item.entry.id !== notice.entry.id), notice]);
  }, []);
  const syncLocked = useRef(false);
  // apiMessage with the current translator and field labels. Kept in a ref so
  // the memoised sync callback below does not depend on them.
  const errorText = useRef<(reason: unknown) => string>((reason) => apiMessage(reason));
  useEffect(() => {
    const fileLabel = t("invoiceFile");
    errorText.current = (reason) =>
      apiMessage(reason, {
        t: tf,
        labels: {
          type: t("type"),
          title: t("titleField"),
          description: t("descriptionField"),
          invoiceNumber: invoiceLabels.number,
          amount: t("amount"),
          currency: t("currency"),
          invoiceDate: t("date"),
          fileName: fileLabel,
          mimeType: fileLabel,
          sizeBytes: fileLabel,
        },
      });
  });

  const refreshRecords = useCallback(async () => {
    if (!ownerId || syncLocked.current) return;
    syncLocked.current = true;
    try {
      await migrateLegacyEntries(ownerId);
      const pending = await listPendingEntries(ownerId);
      setAllEntries((previous) => [...previous.filter((item) => !isPendingEntry(item)), ...pending.map((item) => item.entry)]);
      setLoading(false);

      let remote: KassenbuchEntry[];
      try {
        remote = await getKassenbuchEntries();
      } catch (reason) {
        if (!(reason instanceof ApiError && (reason.status === 404 || reason.status === 405))) {
          setError(errorText.current(reason));
        }
        return;
      }
      setAllEntries([...remote, ...pending.map((item) => item.entry)]);
      if (pending.length === 0) return;

      setSyncing(true);
      for (const item of pending) {
        try {
          const saved = await createKassenbuchEntry({
            type: item.entry.type,
            title: item.entry.title,
            description: item.entry.description,
            amount: item.entry.amount,
            currency: item.entry.currency,
            date: item.entry.date,
            file: item.file,
            fileName: item.entry.fileName,
            clientId: item.clientId,
            invoiceNumber: item.entry.invoiceNumber || undefined,
          });
          await removePendingEntry(item.key);
          setAllEntries((previous) => [saved, ...previous.filter((entry) => entry.id !== item.entry.id && entry.id !== saved.id)]);
        } catch (reason) {
          if (isRejectedUploadError(reason)) {
            // Confirm rejected the stored file (size/type mismatch). The
            // backend already removed the invoice and the upload, so retrying
            // this copy is pointless: drop it and ask for a new upload.
            await removePendingEntry(item.key);
            setAllEntries((previous) => previous.filter((entry) => entry.id !== item.entry.id));
            addReuploadNotice({ kind: "rejected", message: reason.message, entry: item.entry });
            continue;
          }
          const existing = reason instanceof ApiError && reason.status === 409 && item.entry.invoiceNumber
            ? remote.find((entry) => entry.invoiceNumber === item.entry.invoiceNumber)
            : undefined;
          if (existing) {
            await removePendingEntry(item.key);
            setAllEntries((previous) => [existing, ...previous.filter((entry) => entry.id !== item.entry.id && entry.id !== existing.id)]);
            continue;
          }
          setError(errorText.current(reason));
          if (reason instanceof ApiError && [400, 409].includes(reason.status)) continue;
          if (reason instanceof Error && reason.message.includes("Invoice number required")) continue;
          break;
        }
      }
    } catch {
      setError("Yerel kayıtlar okunamadı. Tarayıcı depolama iznini kontrol edin.");
      setLoading(false);
    } finally {
      setSyncing(false);
      syncLocked.current = false;
    }
  }, [ownerId, addReuploadNotice]);

  useEffect(() => {
    if (!ownerId) return;
    const initial = window.setTimeout(() => { void refreshRecords(); }, 0);
    const timer = window.setInterval(() => { void refreshRecords(); }, 60_000);
    const onOnline = () => { void refreshRecords(); };
    const onVisible = () => { if (document.visibilityState === "visible") void refreshRecords(); };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ownerId, refreshRecords]);

  const entries = useMemo(() => allEntries.filter((entry) => {
    if (!entry.date.startsWith(filterYear)) return false;
    return !filterMonth || entry.date.slice(5, 7) === filterMonth;
  }).sort((a, b) => b.date.localeCompare(a.date)), [allEntries, filterYear, filterMonth]);

  const years = useMemo(() => Array.from(new Set([
    new Date().getFullYear().toString(),
    ...allEntries.map((entry) => entry.date.slice(0, 4)),
  ])).sort().reverse(), [allEntries]);

  const summary = useMemo(() => ({
    entries,
    byCurrency: Object.entries(entries.reduce<Record<string, { income: number; expense: number }>>((totals, entry) => {
      const row = totals[entry.currency] ?? { income: 0, expense: 0 };
      row[entry.type] += entry.amount;
      totals[entry.currency] = row;
      return totals;
    }, {})),
  }), [entries]);
  const pendingCount = allEntries.filter(isPendingEntry).length;

  const handleSubmit = async () => {
    const amount = Number(form.amount);
    if (!form.title.trim() || !form.date || !file || !Number.isFinite(amount) || amount <= 0) return;
    const invoiceNumber = form.invoiceNumber.trim();
    if (form.type === "income" && !invoiceNumber) {
      setError(invoiceLabels.required);
      return;
    }
    if (invoiceNumber && allEntries.some((entry) => entry.invoiceNumber?.trim().toLowerCase() === invoiceNumber.toLowerCase())) {
      setError(invoiceLabels.duplicate);
      return;
    }
    if (!ALLOWED_FILE_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setError(invoiceLabels.pdf);
      return;
    }
    if (!ownerId) return;
    setSaving(true);
    setError("");
    try {
      const clientId = crypto.randomUUID();
      const localEntry: KassenbuchEntry = {
        id: `local:${clientId}`,
        type: form.type,
        title: form.title.trim(),
        description: form.description.trim(),
        invoiceNumber: invoiceNumber || undefined,
        amount,
        currency: form.currency,
        date: form.date,
        fileName: file.name,
        fileType: file.type,
        createdAt: new Date().toISOString(),
      };
      await savePendingEntry({ key: `${ownerId}:${clientId}`, ownerId, clientId, entry: localEntry, file });
      setAllEntries((items) => [localEntry, ...items]);
      setForm(emptyForm);
      setFile(null);
      setShowForm(false);
      if (reuploadSourceId) {
        setReuploadNotices((previous) => previous.filter((item) => item.entry.id !== reuploadSourceId));
        setReuploadSourceId(null);
      }
      window.setTimeout(() => { void refreshRecords(); }, 0);
    } catch {
      setError("Belge bu cihazda saklanamadı. Tarayıcı depolama alanını kontrol edin.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const target = allEntries.find((entry) => entry.id === id);
    const warning = target?.invoiceNumber
      ? "Bu fatura ve PDF silinecek. Fatura numarası daha sonra tekrar kullanılamaz. Devam edilsin mi?"
      : "Bu kasa kaydını ve belgesini silmek istiyor musunuz?";
    if (!window.confirm(warning)) return;
    setError("");
    try {
      if (id.startsWith("local:")) {
        if (!ownerId) return;
        await removePendingEntry(`${ownerId}:${id.slice("local:".length)}`);
      } else {
        await deleteKassenbuchEntry(id);
      }
      setAllEntries((items) => items.filter((item) => item.id !== id));
    } catch (reason) {
      setError(errorText.current(reason));
    }
  };

  const savePendingInvoiceNumber = async (id: string) => {
    if (!ownerId || !pendingInvoiceNumber.trim()) return;
    const number = pendingInvoiceNumber.trim();
    if (allEntries.some((entry) => entry.id !== id && entry.invoiceNumber?.toLowerCase() === number.toLowerCase())) {
      setError(invoiceLabels.duplicate);
      return;
    }
    try {
      const pending = (await listPendingEntries(ownerId)).find((item) => item.entry.id === id);
      if (!pending) return;
      await savePendingEntry({ ...pending, entry: { ...pending.entry, invoiceNumber: number } });
      setAllEntries((previous) => previous.map((entry) => entry.id === id ? { ...entry, invoiceNumber: number } : entry));
      setEditingPendingId(null);
      setPendingInvoiceNumber("");
      setError("");
      window.setTimeout(() => { void refreshRecords(); }, 0);
    } catch (reason) {
      setError(errorText.current(reason));
    }
  };

  const handleDownload = async (id: string) => {
    setError("");
    try {
      if (id.startsWith("local:")) {
        const local = (await listPendingEntries(ownerId || "")).find((item) => item.entry.id === id);
        if (!local?.file) throw new Error("Local file missing");
        const url = URL.createObjectURL(local.file);
        const link = document.createElement("a");
        link.href = url;
        link.download = local.entry.fileName || "beleg";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        return;
      }
      const url = await getKassenbuchFileUrl(id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (reason) {
      const entry = allEntries.find((item) => item.id === id);
      if (isStoredFileChangedError(reason) && entry) {
        addReuploadNotice({ kind: "changed", message: reason.message, entry });
        return;
      }
      if (isRecoverableMissingFile(reason, entry)) {
        addReuploadNotice({ kind: "missing", message: recoveryLabels.missing, entry });
        return;
      }
      setError(errorText.current(reason));
    }
  };

  // The invoice keeps its id and number; swap in the confirmed row, drop its
  // notice and reload so the row and its download reflect the new file.
  const handleRecovered = (recovered: KassenbuchEntry) => {
    setAllEntries((previous) => previous.map((entry) => (entry.id === recovered.id ? recovered : entry)));
    setReuploadNotices((previous) => previous.filter((item) => item.entry.id !== recovered.id));
    setRecoveringEntry(null);
    setError("");
    window.setTimeout(() => { void refreshRecords(); }, 0);
  };

  // Opens the existing upload form, prefilled with the invoice whose file has
  // to be uploaded again; only the PDF has to be chosen again.
  const openReupload = (entry: KassenbuchEntry) => {
    setReuploadSourceId(entry.id);
    setForm({
      type: entry.type,
      title: entry.title,
      description: entry.description ?? "",
      invoiceNumber: entry.invoiceNumber ?? "",
      amount: String(entry.amount),
      currency: entry.currency,
      date: entry.date,
    });
    setFile(null);
    setError("");
    setShowForm(true);
  };

  const downloadArchive = async () => {
    const documents = entries.filter((entry) => entry.fileName);
    if (documents.length === 0) {
      setError(archiveLabels.empty);
      return;
    }
    setDownloadingArchive(true);
    setArchiveProgress(0);
    setError("");
    try {
      const { default: PizZip } = await import("pizzip");
      const zip = new PizZip();
      let totalBytes = 0;
      for (const [index, entry] of documents.entries()) {
        let data: ArrayBuffer;
        if (isPendingEntry(entry)) {
          const local = (await listPendingEntries(ownerId || "")).find((item) => item.entry.id === entry.id);
          if (!local?.file) throw new Error("Local file missing");
          data = await local.file.arrayBuffer();
        } else {
          let url: string;
          try {
            url = await getKassenbuchFileUrl(entry.id);
          } catch (reason) {
            if (isStoredFileChangedError(reason)) addReuploadNotice({ kind: "changed", message: reason.message, entry });
            else if (isRecoverableMissingFile(reason, entry)) addReuploadNotice({ kind: "missing", message: recoveryLabels.missing, entry });
            throw reason;
          }
          const parsed = new URL(url, window.location.href);
          const response = await fetch(parsed.href, {
            credentials: parsed.origin === window.location.origin ? "include" : "omit",
          });
          if (!response.ok) throw new Error(`Download failed (${response.status})`);
          data = await response.arrayBuffer();
        }
        totalBytes += data.byteLength;
        if (totalBytes > MAX_ARCHIVE_SIZE) throw new Error("ARCHIVE_TOO_LARGE");
        zip.file(safeArchiveName(entry, index), data);
        setArchiveProgress(index + 1);
      }
      const archive = zip.generate({ type: "blob", compression: "STORE" });
      const objectUrl = URL.createObjectURL(archive);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `kassenbuch_belgeler_${filterYear}${filterMonth ? `_${filterMonth}` : ""}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (reason) {
      setError(reason instanceof Error && reason.message === "ARCHIVE_TOO_LARGE" ? archiveLabels.large : archiveLabels.failed);
    } finally {
      setDownloadingArchive(false);
    }
  };

  const generatePDF = async () => {
    const { default: jsPDF } = await import("jspdf");

    const doc = new jsPDF({ orientation: "landscape" });

    doc.setFontSize(18);
    doc.text(t("modalTitle"), 14, 20);

    doc.setFontSize(11);
    const periodLabel = filterMonth
      ? `${MONTHS_TR[parseInt(filterMonth) - 1]} ${filterYear}`
      : filterYear;
    doc.text(`${t("period")}: ${periodLabel}`, 14, 30);

    doc.setFontSize(10);
    doc.text(summary.byCurrency.map(([currency, totals]) =>
      `${currency}: +${totals.income.toFixed(2)} / -${totals.expense.toFixed(2)} / =${(totals.income - totals.expense).toFixed(2)}`
    ).join("   ") || "—", 14, 38);

    const headers = [t("date"), t("type"), t("titleField"), t("descriptionField"), t("amount"), t("file")];
    const rows = summary.entries.map((e) => [
      e.date,
      e.type === "income" ? t("income") : t("expense"),
      e.invoiceNumber ? `${e.invoiceNumber} - ${e.title}` : e.title,
      e.description || "-",
      `${e.amount.toFixed(2)} ${e.currency}`,
      e.fileName || "-",
    ]);

    const colWidths = [28, 20, 50, 70, 30, 40];
    let y = 48;

    doc.setFontSize(8);
    doc.setFillColor(249, 158, 11);
    doc.setTextColor(255, 255, 255);
    headers.forEach((h, i) => {
      let x = 14;
      for (let j = 0; j < i; j++) x += colWidths[j];
      doc.rect(x, y, colWidths[i], 7, "F");
      doc.text(h, x + 1, y + 5);
    });
    doc.setTextColor(0, 0, 0);

    y += 7;
    rows.forEach((row) => {
      if (y > 185) {
        doc.addPage();
        y = 20;
      }
      doc.setFillColor(245, 245, 245);
      row.forEach((cell, i) => {
        let x = 14;
        for (let j = 0; j < i; j++) x += colWidths[j];
        doc.rect(x, y, colWidths[i], 6, "F");
        doc.text(cell, x + 1, y + 4.5);
      });
      y += 6;
    });

    const fileName = `kassenbuch_${filterYear}${filterMonth ? `_${filterMonth}` : ""}.pdf`;
    doc.save(fileName);
  };

  if (sessionPending) return <div className="p-6">Yükleniyor...</div>;
  if (!isAdmin) return <div className="p-6 text-red-600">Bu alana yalnızca admin erişebilir.</div>;

  return (
    <div className="space-y-6">
      <PageTitle
        namespace="kassenbuch"
        helpKey="kassenbuch"
        action={
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            {t("newEntry")}
          </button>
        }
      />

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {reuploadNotices.map((notice) => (
        <div key={notice.entry.id} role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{notice.entry.title ? `${notice.entry.title}: ` : ""}{notice.message}</span>
          {reuploadMode(notice) === "recreate" ? (
            <button type="button" onClick={() => openReupload(notice.entry)} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-100">{documentT("actions.upload")}</button>
          ) : (
            <button type="button" onClick={() => setRecoveringEntry(notice.entry)} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-100">{recoveryLabels.action}</button>
          )}
        </div>
      ))}
      {pendingCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>{pendingCount} {syncing ? offlineLabels.syncing : offlineLabels.pending}</span>
          <button type="button" onClick={() => { void refreshRecords(); }} disabled={syncing} className="rounded-lg border border-amber-300 px-3 py-1.5 font-medium disabled:opacity-50">{offlineLabels.retry}</button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          value={filterYear}
          onChange={(e) => { setFilterYear(e.target.value); setFilterMonth(""); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <select
          value={filterMonth}
          onChange={(e) => setFilterMonth(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">{t("allYear")}</option>
          {MONTHS_TR.map((m, i) => {
            const idx = (i + 1).toString().padStart(2, "0");
            return (
              <option key={idx} value={idx}>{m}</option>
            );
          })}
        </select>
        <button
          onClick={generatePDF}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          {t("downloadReport")}
        </button>
        <button
          onClick={downloadArchive}
          disabled={loading || downloadingArchive || !entries.some((entry) => entry.fileName)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {downloadingArchive ? `${archiveLabels.working} (${archiveProgress}/${entries.filter((entry) => entry.fileName).length})` : archiveLabels.button}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">{t("totalIncome")}</p>
          {summary.byCurrency.map(([currency, totals]) => <p key={currency} className="text-xl font-bold text-emerald-600">{totals.income.toFixed(2)} {currency}</p>)}
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">{t("totalExpense")}</p>
          {summary.byCurrency.map(([currency, totals]) => <p key={currency} className="text-xl font-bold text-red-500">{totals.expense.toFixed(2)} {currency}</p>)}
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">{t("balance")}</p>
          {summary.byCurrency.map(([currency, totals]) => <p key={currency} className={`text-xl font-bold ${totals.income >= totals.expense ? "text-emerald-600" : "text-red-500"}`}>{(totals.income - totals.expense).toFixed(2)} {currency}</p>)}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">Yükleniyor...</div>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">{t("noEntries")}</p>
          <p className="text-sm text-gray-400 mt-1">{t("noEntriesDesc")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    entry.type === "income"
                      ? "bg-emerald-100 text-emerald-600"
                      : "bg-red-100 text-red-500"
                  }`}
                >
                  {entry.type === "income" ? (
                    <ArrowUpFromLine className="w-5 h-5" />
                  ) : (
                    <ArrowDownFromLine className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">{entry.title}</h4>
                      {entry.invoiceNumber && <p className="text-xs font-medium text-gray-600 mt-0.5">{invoiceLabels.number}: {entry.invoiceNumber}</p>}
                      <p className="text-sm text-gray-500 mt-0.5">{entry.description}</p>
                      {isPendingEntry(entry) && entry.type === "income" && !entry.invoiceNumber && (
                        <div className="mt-2">
                          {editingPendingId === entry.id ? (
                            <div className="flex flex-wrap gap-2">
                              <input aria-label={invoiceLabels.number} value={pendingInvoiceNumber} maxLength={100} onChange={(event) => setPendingInvoiceNumber(event.target.value)} className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm" placeholder="RE-2026-001" />
                              <button type="button" onClick={() => { void savePendingInvoiceNumber(entry.id); }} disabled={!pendingInvoiceNumber.trim()} className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">{t("save")}</button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => { setEditingPendingId(entry.id); setPendingInvoiceNumber(""); }} className="text-xs font-medium text-orange-700 underline">{invoiceLabels.addNumber}</button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-lg font-bold ${entry.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                        {entry.type === "income" ? "+" : "-"}{entry.amount.toFixed(2)} {entry.currency}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{entry.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        entry.type === "income"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {entry.type === "income" ? t("income") : t("expense")}
                    </span>
                    {isPendingEntry(entry) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{offlineLabels.badge}</span>}
                    {entry.fileName && (
                      <button
                        onClick={() => handleDownload(entry.id)}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        {entry.fileType?.startsWith("image/") ? (
                          <ImageIcon className="w-3.5 h-3.5" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                        {entry.fileName}
                      </button>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(entry.id)}
                  disabled={syncing && isPendingEntry(entry)}
                  className="p-1.5 hover:bg-red-50 rounded-lg shrink-0"
                  title={t("delete")}
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {recoveringEntry && (
        <InvoiceFileRecoveryDialog
          entry={recoveringEntry}
          onClose={() => setRecoveringEntry(null)}
          onRecovered={handleRecovered}
        />
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">{t("modalTitle")}</h2>
              <button
                onClick={() => { setShowForm(false); setFile(null); setForm(emptyForm); setReuploadSourceId(null); }}
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("type")}</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: "income" })}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      form.type === "income"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {t("income")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: "expense" })}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      form.type === "expense"
                        ? "bg-red-50 border-red-300 text-red-700"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {t("expense")}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("titleField")}</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={t("titlePlaceholder")}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("descriptionField")}</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t("descriptionPlaceholder")}
                  rows={2}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                />
              </div>

              <div>
                  <label htmlFor="kassenbuch-invoice-number" className="block text-sm font-medium text-gray-700 mb-1.5">{invoiceLabels.number}</label>
                  <input
                    id="kassenbuch-invoice-number"
                    type="text"
                    autoComplete="off"
                    maxLength={100}
                    value={form.invoiceNumber}
                    onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                    placeholder="z. B. 2026-001"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                  />
                  <p className="mt-1.5 text-xs text-gray-500">{invoiceLabels.required}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("amount")}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder={t("amountPlaceholder")}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("currency")}</label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                  >
                    <option value="€">€ - Euro</option>
                    <option value="₺">₺ - TL</option>
                    <option value="$">$ - USD</option>
                    <option value="£">£ - GBP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("date")}</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{t("invoiceFile")}</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null;
                    if (selected && (!ALLOWED_FILE_TYPES.includes(selected.type) || selected.size > MAX_FILE_SIZE)) {
                      setFile(null);
                      setError(invoiceLabels.pdf);
                    } else {
                      setFile(selected);
                      setError("");
                    }
                  }}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100"
                />
                {file && (
                  <p className="text-xs text-gray-400 mt-1">{file.name}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">{invoiceLabels.pdf}</p>
              </div>
            </div>
            <div className="flex gap-3 p-6 border-t border-gray-100">
              <button
                onClick={() => { setShowForm(false); setFile(null); setForm(emptyForm); setReuploadSourceId(null); }}
                className="flex-1 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                onClick={handleSubmit}
                disabled={saving || !form.title.trim() || !form.amount || !form.date || !file || (form.type === "income" && !form.invoiceNumber.trim())}
                className="flex-1 py-2.5 text-sm font-medium text-white bg-orange-500 rounded-xl hover:bg-orange-600 transition-colors disabled:opacity-50"
              >
                {saving ? "Yükleniyor..." : t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
