"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FileText, Loader2, Plus, Save, Trash2, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { useSession } from "@/lib/auth-client";
import { ApiError, isRejectedUploadError } from "@/lib/api/client";
import { createKassenbuchEntry, getKassenbuchEntries, getKassenbuchFileUrl } from "@/lib/api/kassenbuch";
import { listPendingEntries, removePendingEntry, savePendingEntry } from "@/lib/kassenbuchOffline";
import type { KassenbuchEntry } from "@/types/kassenbuch";
import type { CreateInvoiceBody, InvoiceLine, InvoiceSender } from "@/types/invoice";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ORGANIZATION, SITE_NAME } from "@/lib/site-config";

type FormLine = InvoiceLine & { key: number };
type InvoiceForm = Omit<CreateInvoiceBody, "clientId" | "items"> & { items: FormLine[] };
type InvoiceDefaults = { sender: InvoiceSender; paymentTerms: string; note: string };

const defaultsKey = (ownerId: string) => `rechnung-defaults:v1:${ownerId}`;

function readDefaults(ownerId: string): InvoiceDefaults | null {
  try {
    const raw = window.localStorage.getItem(defaultsKey(ownerId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Record<string, unknown>;
    const sender = value.sender as Record<string, unknown> | undefined;
    const senderFields: (keyof InvoiceSender)[] = ["name", "address", "taxNumber", "email", "phone", "bankName", "accountHolder", "iban", "bic"];
    if (!sender || !senderFields.every((field) => typeof sender[field] === "string") || typeof value.paymentTerms !== "string" || typeof value.note !== "string") return null;
    return { sender: sender as unknown as InvoiceSender, paymentTerms: value.paymentTerms, note: value.note };
  } catch {
    return null;
  }
}

const COPY = {
  tr: { subtitle: "Faturayı hazırlayın, önizleyin ve kaydedin.", new: "Yeni fatura", save: "Faturayı kaydet", saving: "Kaydediliyor...", number: "Numara kayıt sırasında otomatik verilir", recipient: "Fatura alıcısı", name: "Ad veya firma adı", address: "Adres", serviceDate: "Hizmet tarihi", issueDate: "Fatura tarihi", lines: "Hizmetler", addLine: "Satır ekle", description: "Açıklama", amount: "Tutar (€)", terms: "Ödeme koşulları", note: "Fatura notu", sender: "Firma ve banka bilgileri", preview: "Fatura önizlemesi", unsaved: "Taslak · numara henüz verilmedi", saved: "Fatura kaydedildi ve Kassenbuch’a eklendi", pdf: "PDF indir", draftDownload: "Taslak PNG indir", list: "Kaydedilen faturalar", empty: "Henüz fatura bulunmuyor.", open: "Ödeme bekliyor", paid: "Ödendi", markPaid: "Ödendi olarak kaydet", paymentDate: "Ödeme tarihi", method: "Ödeme yöntemi", cash: "Nakit", transfer: "Banka havalesi", card: "Kart", cancel: "Vazgeç", confirm: "Ödemeyi kaydet", unavailable: "Fatura sunucu API’si henüz hazır değil. Önizleme kullanılabilir; kayıt için backend bağlantısı gerekiyor.", invalid: "Alıcı adı ve adresi, hizmet tarihi ve tutarı pozitif en az bir hizmet satırı girin.", error: "İşlem tamamlanamadı. Lütfen tekrar deneyin.", tax: "Vergi ve yasal fatura bilgilerini kaydetmeden önce kontrol edin." },
  en: { subtitle: "Prepare, preview, and save an invoice.", new: "New invoice", save: "Save invoice", saving: "Saving...", number: "Number is assigned automatically on save", recipient: "Recipient", name: "Name or company", address: "Address", serviceDate: "Service date", issueDate: "Invoice date", lines: "Services", addLine: "Add line", description: "Description", amount: "Amount (€)", terms: "Payment terms", note: "Invoice note", sender: "Company and bank details", preview: "Invoice preview", unsaved: "Draft · number not assigned", saved: "Invoice saved and added to Kassenbuch", pdf: "Download PDF", draftDownload: "Download draft PNG", list: "Saved invoices", empty: "No invoices yet.", open: "Awaiting payment", paid: "Paid", markPaid: "Mark as paid", paymentDate: "Payment date", method: "Payment method", cash: "Cash", transfer: "Bank transfer", card: "Card", cancel: "Cancel", confirm: "Save payment", unavailable: "The invoice API is not ready yet. Preview is available; saving requires the backend.", invalid: "Enter recipient name and address, service date, and at least one service with a positive amount.", error: "The action could not be completed. Please retry.", tax: "Check tax and legal invoice details before saving." },
  de: { subtitle: "Rechnung vorbereiten, prüfen und speichern.", new: "Neue Rechnung", save: "Rechnung speichern", saving: "Wird gespeichert...", number: "Nummer wird beim Speichern automatisch vergeben", recipient: "Rechnungsempfänger", name: "Name oder Firma", address: "Adresse", serviceDate: "Leistungsdatum", issueDate: "Rechnungsdatum", lines: "Leistungen", addLine: "Position hinzufügen", description: "Beschreibung", amount: "Betrag (€)", terms: "Zahlungsbedingungen", note: "Rechnungshinweis", sender: "Firmen- und Bankdaten", preview: "Rechnungsvorschau", unsaved: "Entwurf · Nummer noch nicht vergeben", saved: "Rechnung gespeichert und ins Kassenbuch übernommen", pdf: "PDF herunterladen", draftDownload: "Entwurf als PNG laden", list: "Gespeicherte Rechnungen", empty: "Noch keine Rechnungen vorhanden.", open: "Zahlung offen", paid: "Bezahlt", markPaid: "Als bezahlt markieren", paymentDate: "Zahlungsdatum", method: "Zahlungsart", cash: "Bar", transfer: "Überweisung", card: "Karte", cancel: "Abbrechen", confirm: "Zahlung speichern", unavailable: "Die Rechnungs-API ist noch nicht bereit. Die Vorschau ist verfügbar; Speichern benötigt das Backend.", invalid: "Empfängername und -adresse, Leistungsdatum und mindestens eine Position mit positivem Betrag eingeben.", error: "Der Vorgang konnte nicht abgeschlossen werden. Bitte erneut versuchen.", tax: "Steuerliche und rechtliche Angaben vor dem Speichern prüfen." },
} as const;

function today(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function freshForm(): InvoiceForm {
  return {
    issueDate: today(),
    serviceDate: today(),
    recipient: { name: "", address: "" },
    sender: {
      name: ORGANIZATION.name, address: ORGANIZATION.address,
      taxNumber: ORGANIZATION.taxNumber, email: ORGANIZATION.email, phone: ORGANIZATION.phone,
      bankName: ORGANIZATION.bankName, accountHolder: ORGANIZATION.accountHolder,
      iban: ORGANIZATION.iban, bic: ORGANIZATION.bic,
    },
    items: [{ key: 0, description: "", amount: 0 }],
    paymentTerms: "Zahlbar innerhalb von 14 Tagen ohne Abzug.",
    note: "Diese Rechnung wurde maschinell erstellt und ist ohne Unterschrift gültig.",
  };
}

function money(amount: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(amount);
}

function dateLabel(value: string): string {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}.${month}.${year}` : value;
}

function apiMessage(reason: unknown, fallback: string, unavailable: string): string {
  if (reason instanceof ApiError) {
    if (reason.status === 404 || reason.status === 405) return unavailable;
    if (reason.status === 400 && Array.isArray(reason.issues)) {
      const details = reason.issues.filter((issue): issue is { message: string } =>
        !!issue && typeof issue === "object" && "message" in issue && typeof issue.message === "string"
      ).map((issue) => issue.message);
      if (details.length) return details.join(" ");
    }
    return reason.message;
  }
  return reason instanceof Error ? reason.message : fallback;
}

const inputClass = "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-gray-50";

async function previewToPdf(preview: HTMLDivElement): Promise<Blob> {
  const [{ default: html2canvas }, { default: JsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  const canvas = await html2canvas(preview, { scale: 2, backgroundColor: "#ffffff" });
  const pdf = new JsPDF({ unit: "mm", format: "a4" });
  const width = 190;
  const height = canvas.height * width / canvas.width;
  const scale = Math.min(1, 277 / height);
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", 10, 10, width * scale, height * scale);
  return pdf.output("blob");
}

function nextInvoiceNumber(entries: KassenbuchEntry[], year: string): string {
  const prefix = `RE-${year}-`;
  const last = entries.reduce((max, entry) => {
    const number = entry.invoiceNumber;
    if (!number?.startsWith(prefix)) return max;
    const suffix = number.slice(prefix.length);
    return /^\d+$/.test(suffix) ? Math.max(max, Number(suffix)) : max;
  }, 0);
  return `${prefix}${String(last + 1).padStart(3, "0")}`;
}

export default function RechnungPage() {
  const { locale } = useLocale();
  const t = COPY[locale] ?? COPY.tr;
  const pdfLabel = locale === "de" ? "PDF herunterladen" : locale === "en" ? "Download PDF" : "PDF indir";
  const draftPdfLabel = locale === "de" ? "Entwurf als PDF laden" : locale === "en" ? "Download draft PDF" : "Taslak PDF indir";
  const unavailableMessage = locale === "de" ? "Die Kassenbuch-Verbindung ist noch nicht bereit." : locale === "en" ? "The Kassenbuch connection is not ready yet." : "Kassenbuch bağlantısı henüz hazır değil.";
  const { data: session, isPending } = useSession();
  const isAdmin = !isPending && (session?.user as Record<string, unknown> | undefined)?.role === "admin";
  const ownerId = isAdmin ? session?.user.id : undefined;
  const [form, setForm] = useState<InvoiceForm>(() => freshForm());
  const [entries, setEntries] = useState<KassenbuchEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState<KassenbuchEntry | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [savedDefaults, setSavedDefaults] = useState<InvoiceDefaults | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const nextLineKey = useRef(1);
  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      const defaults = readDefaults(ownerId);
      setSavedDefaults(defaults);
      if (defaults) setForm((previous) => ({ ...previous, ...defaults }));
    });
    return () => { cancelled = true; };
  }, [ownerId]);

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    const load = async () => {
      let pending: KassenbuchEntry[] = [];
      try { pending = (await listPendingEntries(ownerId)).map((item) => item.entry); }
      catch { /* Remote entries can still load. */ }
      let remote: KassenbuchEntry[] = [];
      try { remote = await getKassenbuchEntries(); }
      catch (reason) {
        if (!(reason instanceof ApiError && (reason.status === 404 || reason.status === 405)) && !cancelled) {
          setError(apiMessage(reason, t.error, unavailableMessage));
        }
      }
      if (!cancelled) {
        setEntries([...remote, ...pending]);
        setLoadingList(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [ownerId, t.error, unavailableMessage]);

  const total = useMemo(() => form.items.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0), [form.items]);

  const updateLine = (key: number, patch: Partial<FormLine>) => {
    setForm((previous) => ({ ...previous, items: previous.items.map((item) => item.key === key ? { ...item, ...patch } : item) }));
  };

  const resetForm = () => {
    setForm({ ...freshForm(), ...savedDefaults });
    setCurrentEntry(null);
    setConfirmSaveOpen(false);
    setInvoiceNumber("");
    setError("");
    setSuccess("");
    nextLineKey.current = 1;
  };

  const requestInvoiceSave = () => {
    if (currentEntry || saving || !ownerId || loadingList) return;
    const validItems = form.items.filter((item) => item.description.trim() && item.amount > 0 && Number.isFinite(item.amount));
    if (!form.recipient.name.trim() || !form.recipient.address.trim() || !form.serviceDate || !form.issueDate || validItems.length !== form.items.length || validItems.length === 0 || !form.sender.name.trim() || !form.sender.address.trim()) {
      setError(t.invalid);
      return;
    }
    const number = invoiceNumber.trim() || nextInvoiceNumber(entries, form.issueDate.slice(0, 4));
    if (entries.some((entry) => entry.invoiceNumber === number)) {
      setError(locale === "de" ? "Diese Rechnungsnummer ist bereits vergeben." : locale === "en" ? "This invoice number is already in use." : "Bu fatura numarası zaten kullanılıyor.");
      return;
    }
    setError("");
    setConfirmSaveOpen(true);
  };

  const saveDefaults = () => {
    if (!ownerId || currentEntry) return;
    const defaults: InvoiceDefaults = { sender: form.sender, paymentTerms: form.paymentTerms, note: form.note };
    try {
      window.localStorage.setItem(defaultsKey(ownerId), JSON.stringify(defaults));
      setSavedDefaults(defaults);
      setError("");
      setSuccess(locale === "de" ? "Stammdaten auf diesem Gerät gespeichert." : locale === "en" ? "Default details saved on this device." : "Sabit bilgiler bu cihazda kaydedildi.");
    } catch {
      setError(locale === "de" ? "Stammdaten konnten nicht gespeichert werden." : locale === "en" ? "Default details could not be saved." : "Sabit bilgiler kaydedilemedi.");
    }
  };

  const saveInvoice = async () => {
    if (currentEntry || saving || !ownerId) return;
    const validItems = form.items.filter((item) => item.description.trim() && item.amount > 0 && Number.isFinite(item.amount));
    if (!form.recipient.name.trim() || !form.recipient.address.trim() || !form.serviceDate || !form.issueDate || validItems.length !== form.items.length || validItems.length === 0 || !form.sender.name.trim() || !form.sender.address.trim()) {
      setError(t.invalid);
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const number = invoiceNumber.trim() || nextInvoiceNumber(entries, form.issueDate.slice(0, 4));
      if (entries.some((entry) => entry.invoiceNumber === number)) {
        setError(locale === "de" ? "Diese Rechnungsnummer ist bereits vergeben." : locale === "en" ? "This invoice number is already in use." : "Bu fatura numarası zaten kullanılıyor.");
        return;
      }
      setInvoiceNumber(number);
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (!previewRef.current) throw new Error("Preview missing");
      const pdf = await previewToPdf(previewRef.current);
      if (pdf.size > 10 * 1024 * 1024) {
        setError(locale === "de" ? "Die PDF-Datei ist größer als 10 MB." : locale === "en" ? "The PDF exceeds 10 MB." : "PDF 10 MB sınırını aşıyor.");
        return;
      }
      const clientId = crypto.randomUUID();
      const entry: KassenbuchEntry = {
        id: `local:${clientId}`, type: "income", title: `Rechnung ${number}`,
        description: form.recipient.name.trim(), amount: Math.round(total * 100) / 100,
        currency: "€", date: form.issueDate, fileName: `Rechnung_${number}.pdf`,
        fileType: "application/pdf", createdAt: new Date().toISOString(), invoiceNumber: number,
      };
      await savePendingEntry({ key: `${ownerId}:${clientId}`, ownerId, clientId, entry, file: pdf });
      setCurrentEntry(entry);
      setEntries((previous) => [entry, ...previous]);
      setSuccess(`${t.saved}: ${number}`);
      try {
        const remote = await createKassenbuchEntry({
          type: "income", title: entry.title, description: entry.description,
          amount: entry.amount, currency: entry.currency, date: entry.date,
          file: pdf, fileName: entry.fileName, clientId, invoiceNumber: number,
        });
        await removePendingEntry(`${ownerId}:${clientId}`);
        setCurrentEntry(remote);
        setEntries((previous) => [remote, ...previous.filter((item) => item.id !== entry.id)]);
      } catch (reason) {
        if (isRejectedUploadError(reason)) {
          // Confirm rejected the stored PDF and the backend discarded the
          // invoice: drop the local copy and let the admin save it again.
          await removePendingEntry(`${ownerId}:${clientId}`);
          setCurrentEntry(null);
          setEntries((previous) => previous.filter((item) => item.id !== entry.id));
          setSuccess("");
          setError(reason.message);
        } else if (reason instanceof ApiError && reason.status === 409) {
          await removePendingEntry(`${ownerId}:${clientId}`);
          setCurrentEntry(null);
          setEntries((previous) => previous.filter((item) => item.id !== entry.id));
          setSuccess("");
          setError(locale === "de" ? "Diese Rechnungsnummer ist bereits vergeben. Bitte eine andere Nummer wählen." : locale === "en" ? "This invoice number is already in use. Choose another number." : "Bu fatura numarası zaten kullanılıyor. Başka numara seçin.");
        } else {
          setSuccess(`${t.saved}: ${number} · ${locale === "de" ? "auf diesem Gerät gespeichert" : locale === "en" ? "saved on this device" : "bu cihazda saklandı"}`);
        }
      }
    } catch (reason) {
      setError(apiMessage(reason, t.error, unavailableMessage));
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = async (entry: KassenbuchEntry) => {
    setError("");
    try {
      let blob: Blob;
      if (entry.id.startsWith("local:")) {
        const pending = (await listPendingEntries(ownerId || "")).find((item) => item.entry.id === entry.id);
        if (!pending?.file) throw new Error("Local PDF missing");
        blob = pending.file;
      } else {
        const url = await getKassenbuchFileUrl(entry.id);
        const response = await fetch(url, { credentials: new URL(url, window.location.href).origin === window.location.origin ? "include" : "omit" });
        if (!response.ok) throw new Error(`Download failed (${response.status})`);
        blob = await response.blob();
      }
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = entry.fileName || `Rechnung_${entry.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (reason) {
      setError(apiMessage(reason, t.error, unavailableMessage));
    }
  };

  const downloadDraft = async () => {
    if (!previewRef.current) return;
    setError("");
    try {
      const pdf = await previewToPdf(previewRef.current);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Rechnung_Entwurf_${form.issueDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setError(t.error);
    }
  };

  if (isPending) return <div className="p-6 text-gray-500">...</div>;
  if (!isAdmin) return <div className="p-6 text-red-600">Bu alana yalnızca admin erişebilir.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle title="Rechnung" />
          <p className="mt-1 text-sm text-gray-500">{t.subtitle}</p>
        </div>
        <button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-orange-300 hover:text-orange-700">
          <Plus className="h-4 w-4" /> {t.new}
        </button>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" />{success}</div>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <fieldset disabled={Boolean(currentEntry)} className="space-y-6">
            <div className="rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-800">
              <label className="font-semibold" htmlFor="rechnung-number">Rechnungsnummer</label>
              <input id="rechnung-number" className={`mt-2 ${inputClass}`} value={currentEntry?.invoiceNumber || invoiceNumber || (loadingList ? "" : nextInvoiceNumber(entries, form.issueDate.slice(0, 4)))} onChange={(event) => setInvoiceNumber(event.target.value)} />
            </div>

            <section className="space-y-3">
              <h2 className="font-semibold text-gray-900">{t.recipient}</h2>
              <input aria-label={t.name} placeholder={t.name} className={inputClass} value={form.recipient.name} onChange={(event) => setForm((previous) => ({ ...previous, recipient: { ...previous.recipient, name: event.target.value } }))} />
              <textarea aria-label={t.address} placeholder={t.address} rows={3} className={inputClass} value={form.recipient.address} onChange={(event) => setForm((previous) => ({ ...previous, recipient: { ...previous.recipient, address: event.target.value } }))} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-gray-600">{t.issueDate}<input type="date" className={`mt-1 ${inputClass}`} value={form.issueDate} onChange={(event) => setForm((previous) => ({ ...previous, issueDate: event.target.value }))} /></label>
                <label className="text-xs font-medium text-gray-600">{t.serviceDate}<input type="date" className={`mt-1 ${inputClass}`} value={form.serviceDate} onChange={(event) => setForm((previous) => ({ ...previous, serviceDate: event.target.value }))} /></label>
              </div>
            </section>

            <section className="space-y-3 border-t border-gray-100 pt-5">
              <div className="flex items-center justify-between"><h2 className="font-semibold text-gray-900">{t.lines}</h2><button type="button" onClick={() => setForm((previous) => ({ ...previous, items: [...previous.items, { key: nextLineKey.current++, description: "", amount: 0 }] }))} className="text-sm font-medium text-orange-600 hover:text-orange-700">+ {t.addLine}</button></div>
              {form.items.map((item) => (
                <div key={item.key} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <div className="flex gap-2"><input aria-label={t.description} placeholder={t.description} className={inputClass} value={item.description} onChange={(event) => updateLine(item.key, { description: event.target.value })} /><button type="button" aria-label="Satırı sil" disabled={form.items.length === 1} onClick={() => setForm((previous) => ({ ...previous, items: previous.items.filter((line) => line.key !== item.key) }))} className="rounded-lg p-2 text-gray-400 hover:text-red-600 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button></div>
                  <label className="mt-2 block text-xs font-medium text-gray-600">{t.amount}<input type="number" min="0" step="0.01" className={`mt-1 ${inputClass}`} value={item.amount || ""} onChange={(event) => updateLine(item.key, { amount: Number(event.target.value) })} /></label>
                </div>
              ))}
              <div className="flex justify-between rounded-xl bg-orange-50 px-4 py-3 font-bold text-orange-900"><span>Gesamtbetrag</span><span>{money(total)}</span></div>
            </section>

            <section className="space-y-3 border-t border-gray-100 pt-5">
              <label className="block text-sm font-medium text-gray-700">{t.terms}<textarea rows={2} className={`mt-1 ${inputClass}`} value={form.paymentTerms} onChange={(event) => setForm((previous) => ({ ...previous, paymentTerms: event.target.value }))} /></label>
              <label className="block text-sm font-medium text-gray-700">{t.note}<textarea rows={2} className={`mt-1 ${inputClass}`} value={form.note} onChange={(event) => setForm((previous) => ({ ...previous, note: event.target.value }))} /></label>
            </section>

            <details className="border-t border-gray-100 pt-5"><summary className="cursor-pointer font-semibold text-gray-900">{t.sender}</summary>
              <div className="mt-3 space-y-3">
                {([ ["name", "Firmenname"], ["address", "Adresse"], ["taxNumber", "Steuer-Nr."], ["email", "E-Mail"], ["phone", "Telefon"], ["bankName", "Bank"], ["accountHolder", "Kontoinhaber"], ["iban", "IBAN"], ["bic", "BIC"] ] as const).map(([key, label]) => (
                  <label key={key} className="block text-xs font-medium text-gray-600">{label}{key === "address"
                    ? <textarea rows={3} className={`mt-1 ${inputClass}`} value={form.sender.address} onChange={(event) => setForm((previous) => ({ ...previous, sender: { ...previous.sender, address: event.target.value } }))} />
                    : <input className={`mt-1 ${inputClass}`} value={form.sender[key]} onChange={(event) => setForm((previous) => ({ ...previous, sender: { ...previous.sender, [key]: event.target.value } }))} />}</label>
                ))}
                <p className="text-xs text-gray-500">{locale === "de" ? "Für künftige Rechnungen auf diesem Gerät speichern." : locale === "en" ? "Save for future invoices on this device." : "Sonraki faturalar için bu cihazda saklayın."}</p>
                <button type="button" onClick={saveDefaults} className="inline-flex items-center gap-2 rounded-lg border border-orange-300 px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"><Save className="h-4 w-4" />{locale === "de" ? "Stammdaten speichern" : locale === "en" ? "Save default details" : "Sabit bilgileri kaydet"}</button>
              </div>
            </details>
          </fieldset>
          <div className="mt-4 flex flex-wrap gap-2">
            {!currentEntry && <button type="button" onClick={requestInvoiceSave} disabled={saving || loadingList} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? t.saving : t.save}</button>}
            {!currentEntry && <button type="button" onClick={downloadDraft} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:border-orange-300"><Download className="h-4 w-4" />{draftPdfLabel}</button>}
            {currentEntry && <button type="button" onClick={() => downloadPdf(currentEntry)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"><Download className="h-4 w-4" />{pdfLabel}</button>}
          </div>
        </div>

        <div className="xl:sticky xl:top-6">
          <p className="mb-3 text-sm font-semibold text-gray-600">{t.preview}</p>
          <div ref={previewRef} className="mx-auto max-w-[820px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg">
            <div className="border-b border-gray-100 px-7 py-7 md:px-10 md:py-9">
              <div className="flex flex-wrap items-start justify-between gap-6"><div className="text-2xl font-black tracking-tight text-orange-600">{SITE_NAME}</div><div className="text-right"><h2 className="text-2xl font-bold tracking-widest text-slate-900">RECHNUNG</h2><p className="mt-1 text-sm text-gray-500">{currentEntry?.invoiceNumber || invoiceNumber || (loadingList ? t.unsaved : nextInvoiceNumber(entries, form.issueDate.slice(0, 4)))}</p></div></div>
              <div className="mt-10 grid gap-8 text-sm md:grid-cols-2"><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Absender</p><p className="font-semibold text-gray-900">{form.sender.name}</p><p className="whitespace-pre-line text-gray-600">{form.sender.address}</p><p className="mt-2 text-gray-600">Steuer-Nr. {form.sender.taxNumber}</p></div><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Rechnungsempfänger</p><p className="font-semibold text-gray-900">{form.recipient.name || "—"}</p><p className="whitespace-pre-line text-gray-600">{form.recipient.address || "—"}</p></div></div>
              <div className="mt-8 grid grid-cols-2 gap-4 border-y border-gray-100 py-4 text-sm"><p><span className="block text-xs text-gray-400">Rechnungsdatum</span>{dateLabel(form.issueDate)}</p><p><span className="block text-xs text-gray-400">Leistungsdatum</span>{dateLabel(form.serviceDate)}</p></div>
              <div className="mt-7 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b-2 border-slate-900 text-left text-xs uppercase tracking-wider text-gray-500"><th className="pb-3">Pos.</th><th className="pb-3">Leistung</th><th className="pb-3 text-right">Betrag</th></tr></thead><tbody>{form.items.map((item, index) => <tr key={item.key} className="border-b border-gray-100 align-top"><td className="py-3 text-gray-400">{index + 1}</td><td className="py-3 text-gray-800">{item.description || "—"}</td><td className="py-3 text-right font-medium text-gray-900">{money(item.amount || 0)}</td></tr>)}</tbody></table></div>
              <div className="mt-6 flex justify-end"><div className="min-w-48 rounded-xl bg-slate-900 px-5 py-4 text-right text-white"><span className="mr-4 text-xs uppercase tracking-wider text-slate-300">Gesamtbetrag</span><strong className="text-lg">{money(total)}</strong></div></div>
              <div className="mt-10 grid gap-6 border-t border-gray-100 pt-6 text-sm md:grid-cols-2"><div><p className="font-semibold text-slate-900">Bankverbindung</p><p className="mt-2 text-gray-600">{form.sender.bankName}<br />{form.sender.accountHolder}<br />IBAN: {form.sender.iban}<br />BIC: {form.sender.bic}</p></div><div><p className="font-semibold text-slate-900">Zahlungsbedingungen</p><p className="mt-2 whitespace-pre-line text-gray-600">{form.paymentTerms}</p><p className="mt-3 whitespace-pre-line text-gray-500">{form.note}</p></div></div>
            </div>
            <div className="bg-slate-900 px-7 py-4 text-xs text-slate-200 md:px-10">{form.sender.email} · {form.sender.phone}</div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmSaveOpen}
        title={locale === "de" ? "Rechnung endgültig speichern?" : locale === "en" ? "Save this invoice?" : "Faturayı kaydetmek istediğinize emin misiniz?"}
        message={locale === "de"
          ? `Bitte prüfen Sie Rechnungsnummer ${invoiceNumber.trim() || nextInvoiceNumber(entries, form.issueDate.slice(0, 4))}, Empfänger ${form.recipient.name.trim()} und Gesamtbetrag ${money(total)} ein letztes Mal. Eine später gelöschte Rechnungsnummer sollte nicht erneut verwendet werden.`
          : locale === "en"
            ? `Please check invoice number ${invoiceNumber.trim() || nextInvoiceNumber(entries, form.issueDate.slice(0, 4))}, recipient ${form.recipient.name.trim()}, and total ${money(total)} one last time. An invoice number should not be reused after deletion.`
            : `Son kontrolü yaptınız mı? Fatura numarası: ${invoiceNumber.trim() || nextInvoiceNumber(entries, form.issueDate.slice(0, 4))}; alıcı: ${form.recipient.name.trim()}; toplam: ${money(total)}. Silinen bir faturanın numarası yeniden kullanılmamalıdır.`}
        confirmLabel={locale === "de" ? "Ja, Rechnung speichern" : locale === "en" ? "Yes, save invoice" : "Evet, faturayı kaydet"}
        cancelLabel={locale === "de" ? "Weiter prüfen" : locale === "en" ? "Review again" : "Tekrar kontrol et"}
        variant="warning"
        onConfirm={() => { setConfirmSaveOpen(false); void saveInvoice(); }}
        onCancel={() => setConfirmSaveOpen(false)}
      />

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6"><div className="flex items-center gap-2"><FileText className="h-5 w-5 text-orange-500" /><h2 className="text-lg font-bold text-gray-900">{t.list}</h2></div>
        {loadingList ? <p className="mt-5 text-sm text-gray-500">...</p> : entries.filter((entry) => entry.invoiceNumber).length === 0 ? <p className="mt-5 text-sm text-gray-500">{t.empty}</p> : <div className="mt-4 divide-y divide-gray-100">{entries.filter((entry) => entry.invoiceNumber).map((entry) => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold text-gray-900">{entry.invoiceNumber} · {entry.description}</p><p className="text-xs text-gray-500">{dateLabel(entry.date)} · {money(entry.amount)}</p></div><button type="button" onClick={() => downloadPdf(entry)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:border-orange-300">{pdfLabel}</button></div>)}</div>}
      </section>
    </div>
  );
}
