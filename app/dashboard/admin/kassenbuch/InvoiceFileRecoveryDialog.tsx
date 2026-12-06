"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { recoverKassenbuchFile } from "@/lib/api/kassenbuch";
import { ApiError } from "@/lib/api/client";
import type { KassenbuchEntry } from "@/types/kassenbuch";

const ALLOWED_FILE_TYPES = ["application/pdf"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const recoveryText = {
  tr: {
    action: "Yeniden yükle",
    title: "Belgeyi yeniden yükle",
    intro: "Bu faturanın kayıtlı dosyası bozuk veya eksik. Fatura verileri ve numarası değişmez; yalnızca PDF değiştirilir.",
    number: "Rechnung numarası",
    date: "Tarih",
    amount: "Tutar",
    party: "Başlık",
    file: "Yeni PDF",
    pdf: "Yalnızca PDF, en fazla 10 MB.",
    missing: "Bu faturanın kayıtlı dosyası bulunamadı. Lütfen yeniden yükleyin.",
    gone: "Fatura artık mevcut değil. Listeyi yenileyin.",
    failed: "Dosya yüklenemedi. Lütfen tekrar deneyin.",
    cancel: "İptal",
    submit: "Yükle",
    saving: "Yükleniyor...",
  },
  en: {
    action: "Upload again",
    title: "Upload the file again",
    intro: "The stored file of this invoice is damaged or missing. The invoice data and number stay unchanged; only the PDF is replaced.",
    number: "Invoice number",
    date: "Date",
    amount: "Amount",
    party: "Title",
    file: "New PDF",
    pdf: "PDF only, up to 10 MB.",
    missing: "The stored file of this invoice is missing. Please upload it again.",
    gone: "The invoice no longer exists. Refresh the list.",
    failed: "The file could not be uploaded. Please try again.",
    cancel: "Cancel",
    submit: "Upload",
    saving: "Uploading...",
  },
  de: {
    action: "Erneut hochladen",
    title: "Datei erneut hochladen",
    intro: "Die gespeicherte Datei dieser Rechnung ist beschädigt oder fehlt. Rechnungsdaten und Nummer bleiben unverändert; nur das PDF wird ersetzt.",
    number: "Rechnungsnummer",
    date: "Datum",
    amount: "Betrag",
    party: "Titel",
    file: "Neues PDF",
    pdf: "Nur PDF, maximal 10 MB.",
    missing: "Die gespeicherte Datei dieser Rechnung fehlt. Bitte erneut hochladen.",
    gone: "Die Rechnung existiert nicht mehr. Liste neu laden.",
    failed: "Die Datei konnte nicht hochgeladen werden. Bitte erneut versuchen.",
    cancel: "Abbrechen",
    submit: "Hochladen",
    saving: "Wird hochgeladen...",
  },
} as const;

export type RecoveryLabels = (typeof recoveryText)[keyof typeof recoveryText];

export function useRecoveryLabels(): RecoveryLabels {
  const { locale } = useLocale();
  return recoveryText[locale as keyof typeof recoveryText] ?? recoveryText.tr;
}

function recoveryErrorMessage(reason: unknown, labels: RecoveryLabels): string {
  if (reason instanceof ApiError) {
    // 404 means the invoice itself is gone; the backend text ("Invoice not
    // found.") reads like a bug here. Every other status (409 intact / race,
    // 422 mismatch, storage failures) carries a message meant for the user.
    if (reason.status === 404) return labels.gone;
    return reason.message || labels.failed;
  }
  if (reason instanceof Error && reason.message === "PDF must be at most 10 MB") return labels.pdf;
  return labels.failed;
}

interface Props {
  entry: KassenbuchEntry;
  onClose: () => void;
  onRecovered: (entry: KassenbuchEntry) => void;
}

// File-only upload for a numbered invoice whose stored PDF is damaged or
// missing (AKK-302). The invoice data is shown read-only; the backend keeps
// its id and number and only points it at the new file. On any error the
// dialog stays open with the message so the admin can pick a file and retry.
export default function InvoiceFileRecoveryDialog({ entry, onClose, onRecovered }: Props) {
  const labels = useRecoveryLabels();
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!file || saving) return;
    if (!ALLOWED_FILE_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setError(labels.pdf);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const recovered = await recoverKassenbuchFile(entry.id, file, file.name);
      onRecovered(recovered);
    } catch (reason) {
      setError(recoveryErrorMessage(reason, labels));
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (!saving) onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="invoice-file-recovery-title" className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 id="invoice-file-recovery-title" className="text-xl font-bold text-gray-900">{labels.title}</h2>
          <button type="button" onClick={close} disabled={saving} aria-label={labels.cancel} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">{labels.intro}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-gray-50 p-4 text-sm">
            <dt className="text-gray-500">{labels.number}</dt>
            <dd className="font-medium text-gray-900">{entry.invoiceNumber}</dd>
            <dt className="text-gray-500">{labels.date}</dt>
            <dd className="text-gray-900">{entry.date}</dd>
            <dt className="text-gray-500">{labels.amount}</dt>
            <dd className="text-gray-900">{entry.amount.toFixed(2)} {entry.currency}</dd>
            <dt className="text-gray-500">{labels.party}</dt>
            <dd className="text-gray-900">{entry.title}</dd>
          </dl>
          <div>
            <label htmlFor="invoice-file-recovery-file" className="block text-sm font-medium text-gray-700 mb-1.5">{labels.file}</label>
            <input
              id="invoice-file-recovery-file"
              type="file"
              accept="application/pdf,.pdf"
              disabled={saving}
              onChange={(event) => {
                const selected = event.target.files?.[0] || null;
                if (selected && (!ALLOWED_FILE_TYPES.includes(selected.type) || selected.size > MAX_FILE_SIZE)) {
                  setFile(null);
                  setError(labels.pdf);
                } else {
                  setFile(selected);
                  setError("");
                }
              }}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-primary-soft file:text-primary-dark hover:file:bg-primary-light"
            />
            <p className="text-xs text-gray-400 mt-1">{labels.pdf}</p>
          </div>
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        </div>
        <div className="flex gap-3 p-6 border-t border-gray-100">
          <button type="button" onClick={close} disabled={saving} className="flex-1 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors">
            {labels.cancel}
          </button>
          <button type="button" onClick={() => { void submit(); }} disabled={saving || !file} className="flex-1 py-2.5 text-sm font-medium text-white bg-primary rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50">
            {saving ? labels.saving : labels.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
