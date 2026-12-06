"use client";

import { useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { Download, FileArchive, X } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { getStudentById, type StudentProfile } from "@/lib/api/students";
import { GERMAN_CV_LABELS as cv, germanDegreeLabel } from "@/lib/cvLabels";
import {
  getAllStudentDocuments,
  isAdminOnlyDocumentType,
  type ApiDocument,
} from "@/lib/api/documents";

type Locale = "tr" | "de" | "en";

class StoredFileChangedError extends Error {}
type CvProfile = StudentProfile & {
  birthPlace?: string | null;
  studentProfile: (StudentProfile["studentProfile"] & {
    educations?: Array<Record<string, unknown>>;
    experiences?: Array<Record<string, unknown>>;
    skills?: Array<Record<string, unknown>>;
    certificates?: Array<Record<string, unknown>>;
  }) | null;
};

const copy = {
  tr: { pdf: "CV indir", bundle: "Toplu CV", title: "Toplu CV için belgeleri seçin", note: "Lebenslauf PDF her zaman ZIP'e eklenir. Yalnızca seçtiğiniz yüklenmiş belgeler eklenir.", empty: "Öğrencinin yüklediği belge yok.", selectAll: "Tümünü seç", clear: "Seçimi kaldır", close: "Kapat", create: "ZIP indir", loading: "Hazırlanıyor...", error: "İndirme hazırlanamadı. Belgelerin erişimini kontrol edip tekrar deneyin.", contact: "İletişim", personal: "Kişisel bilgiler", summary: "Profil", experience: "İş deneyimi", education: "Eğitim", languages: "Diller", skills: "Yetenekler", certificates: "Sertifikalar", birth: "Doğum", nationality: "Uyruk", ongoing: "Devam ediyor" },
  de: { pdf: "Lebenslauf herunterladen", bundle: "Bewerbungsmappe", title: "Dokumente für die Bewerbungsmappe auswählen", note: "Der Lebenslauf ist immer in der ZIP-Datei. Nur ausgewählte hochgeladene Dokumente werden hinzugefügt.", empty: "Keine hochgeladenen Dokumente vorhanden.", selectAll: "Alle auswählen", clear: "Auswahl aufheben", close: "Schließen", create: "ZIP herunterladen", loading: "Wird vorbereitet...", error: "Der Download konnte nicht vorbereitet werden. Bitte den Dokumentzugriff prüfen und erneut versuchen.", contact: "Kontakt", personal: "Persönliche Angaben", summary: "Profil", experience: "Berufserfahrung", education: "Ausbildung", languages: "Sprachen", skills: "Kenntnisse", certificates: "Zertifikate", birth: "Geburtsdatum", nationality: "Staatsangehörigkeit", ongoing: "Heute" },
  en: { pdf: "Download CV", bundle: "Complete CV", title: "Select documents for the complete CV", note: "The Lebenslauf PDF is always included in the ZIP. Only selected uploaded documents are added.", empty: "The student has no uploaded documents.", selectAll: "Select all", clear: "Clear selection", close: "Close", create: "Download ZIP", loading: "Preparing...", error: "Could not prepare the download. Check document access and try again.", contact: "Contact", personal: "Personal details", summary: "Profile", experience: "Experience", education: "Education", languages: "Languages", skills: "Skills", certificates: "Certificates", birth: "Date of birth", nationality: "Nationality", ongoing: "Present" },
} satisfies Record<Locale, Record<string, string>>;

const value = (item: Record<string, unknown>, key: string) =>
  typeof item[key] === "string" || typeof item[key] === "number" ? String(item[key]) : "";
const items = (source: Record<string, unknown> | null | undefined, key: string): Array<Record<string, unknown>> =>
  Array.isArray(source?.[key]) ? (source[key] as Array<Record<string, unknown>>) : [];
const cleanName = (name: string) => name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim().slice(0, 100) || "belge";
const dateText = (date: string) => date ? date.slice(0, 10) : "";

export default function StudentCvDownloads({ studentId, role }: { studentId: string; role: string | undefined }) {
  const { locale } = useLocale();
  const t = copy[(locale in copy ? locale : "tr") as Locale];
  const cvRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState<CvProfile | null>(null);
  const [documents, setDocuments] = useState<ApiDocument[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sp = profile?.studentProfile;
  const savedEducations = items(sp, "educations");
  const educations = savedEducations.length > 0 ? savedEducations :
    (value(sp ?? {}, "currentSchool") || value(sp ?? {}, "currentFieldOfStudy") ? [{
      institution: value(sp ?? {}, "currentSchool"),
      degree: value(sp ?? {}, "currentEducationLevel"),
      field: value(sp ?? {}, "currentFieldOfStudy"),
      endDate: value(sp ?? {}, "graduationYear"),
    }] : []);
  const experiences = items(sp, "experiences");
  const certificates = items(sp, "certificates");
  const skills = items(sp, "skills");
  const languageSkills = skills.filter((skill) => value(skill, "name").startsWith("lang:"));
  const plainSkills = skills.filter((skill) => !value(skill, "name").startsWith("lang:"));
  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");

  async function loadProfile(): Promise<CvProfile> {
    const fresh = await getStudentById(studentId) as CvProfile;
    if (!fresh.studentProfile) throw new Error("Student profile is unavailable");
    setProfile(fresh);
    return fresh;
  }

  async function buildPdf(): Promise<Blob> {
    const element = cvRef.current;
    if (!element) throw new Error("CV is not ready");
    await document.fonts.ready;
    const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, logging: false, backgroundColor: "#ffffff" });
    const image = canvas.toDataURL("image/jpeg", 0.9);
    const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageHeight = canvas.height * pageWidth / canvas.width;
    for (let page = 0; page * pageHeight < imageHeight; page++) {
      if (page > 0) pdf.addPage();
      pdf.addImage(image, "JPEG", 0, -page * pageHeight, pageWidth, imageHeight);
    }
    return pdf.output("blob");
  }

  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function withBusy(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await task(); }
    catch (cause) {
      console.error("[student-cv-download]", cause);
      // A 409 carries the backend's "upload it again" message; show it as is.
      setError(cause instanceof StoredFileChangedError ? cause.message : t.error);
    }
    finally { setBusy(false); }
  }

  function downloadPdf() {
    void withBusy(async () => {
      const fresh = await loadProfile();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const name = cleanName([fresh.firstName, fresh.lastName].filter(Boolean).join(" ") || studentId).replace(/\s+/g, "-");
      download(await buildPdf(), `${name}-lebenslauf.pdf`);
    });
  }

  function openBundle() {
    void withBusy(async () => {
      const [fresh, docs] = await Promise.all([loadProfile(), getAllStudentDocuments(studentId)]);
      const allowed = role === "admin" ? docs : docs.filter((doc) => !isAdminOnlyDocumentType(doc.documentType));
      setProfile(fresh);
      setDocuments(allowed);
      setSelected([]);
      setOpen(true);
    });
  }

  function downloadBundle() {
    void withBusy(async () => {
      // Refresh the files at download time so a deleted or replaced document cannot be silently included.
      const latest = await getAllStudentDocuments(studentId);
      const allowed = role === "admin" ? latest : latest.filter((doc) => !isAdminOnlyDocumentType(doc.documentType));
      const chosen = allowed.filter((doc) => selected.includes(doc.id));
      const fresh = await loadProfile();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const { createStudentCvArchive } = await import("@/lib/studentCvArchive");
      const archive = await createStudentCvArchive(await (await buildPdf()).arrayBuffer(), chosen, async (id) => {
        const response = await fetch(`/api/student-document-file/${encodeURIComponent(id)}`, { credentials: "include" });
        if (response.status === 409) {
          const body = await response.json().catch(() => ({})) as { error?: unknown };
          const name = chosen.find((doc) => doc.id === id)?.documentName;
          const message = typeof body.error === "string" && body.error ? body.error : t.error;
          throw new StoredFileChangedError(name ? `${name}: ${message}` : message);
        }
        if (!response.ok) throw new Error(`Document download failed: ${id} (${response.status})`);
        return response.arrayBuffer();
      });
      const name = cleanName([fresh.firstName, fresh.lastName].filter(Boolean).join(" ") || studentId).replace(/\s+/g, "-");
      download(new Blob([archive], { type: "application/zip" }), `${name}-toplu-cv.zip`);
      setOpen(false);
    });
  }

  return <>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={downloadPdf} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-50"><Download className="h-4 w-4" />{t.pdf}</button>
      <button type="button" onClick={openBundle} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-brand-400 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-primary-soft disabled:opacity-50"><FileArchive className="h-4 w-4" />{t.bundle}</button>
      {busy && <span role="status" className="self-center text-sm text-gray-500">{t.loading}</span>}
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) setOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label={t.title} className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4"><h2 className="text-xl font-bold text-gray-900">{t.title}</h2><button type="button" aria-label={t.close} disabled={busy} onClick={() => setOpen(false)}><X className="h-5 w-5" /></button></div>
        <p className="mt-2 text-sm text-gray-600">{t.note}</p>
        <div className="mt-4 flex gap-3 text-sm"><button type="button" onClick={() => setSelected(documents.map((doc) => doc.id))} className="text-brand-700 underline">{t.selectAll}</button><button type="button" onClick={() => setSelected([])} className="text-gray-600 underline">{t.clear}</button></div>
        <div className="mt-3 max-h-80 space-y-2 overflow-auto rounded-lg border border-gray-200 p-3">
          {documents.length === 0 && <p className="text-sm text-gray-500">{t.empty}</p>}
          {documents.map((doc) => <label key={doc.id} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-gray-50"><input type="checkbox" checked={selected.includes(doc.id)} onChange={(e) => setSelected((current) => e.target.checked ? [...current, doc.id] : current.filter((id) => id !== doc.id))} className="mt-1 accent-primary" /><span className="min-w-0"><span className="block break-all text-sm font-medium">{doc.documentName || doc.documentType?.name}</span><span className="text-xs text-gray-500">{dateText(doc.createdAt)}</span></span></label>)}
        </div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm">{t.close}</button><button type="button" disabled={busy} onClick={downloadBundle} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{busy ? t.loading : t.create}</button></div>
      </div>
    </div>}
    <div aria-hidden="true" className="fixed left-[-10000px] top-0" style={{ width: 794, zIndex: -1 }}>
      <div ref={cvRef} className="bg-white p-12 text-gray-900" style={{ width: 794, minHeight: 1123, fontFamily: "Arial, sans-serif" }}>
        <div className="flex items-center gap-6 border-b-4 border-primary pb-6">{profile?.image && (
          // The PDF capture needs the original image (including a data URL) rather than Next image optimization.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.image} alt="" className="h-32 w-24 shrink-0 rounded-lg object-cover" />
        )}<div><h1 className="text-4xl font-bold">{fullName}</h1><p className="mt-2 text-xl text-primary-dark">{cv.title}</p></div></div>
        <div className="mt-8 grid grid-cols-[225px_1fr] gap-8 text-sm">
          <aside className="space-y-6 border-r border-gray-200 pr-5">
            <section><h2 className="mb-2 font-bold uppercase text-primary-dark">{cv.contact}</h2><p className="break-all">{profile?.email}</p><p>{profile?.phone}</p><p>{[value(sp ?? {}, "cityOfResidence"), value(sp ?? {}, "countryOfResidence")].filter(Boolean).join(", ")}</p></section>
            <section><h2 className="mb-2 font-bold uppercase text-primary-dark">{cv.personalInfo}</h2><p>{cv.birth}: {dateText(profile?.birthDate ?? "")}{profile?.birthPlace ? `, ${profile.birthPlace}` : ""}</p><p>{cv.nationality}: {value(sp ?? {}, "nationality")}</p></section>
            {languageSkills.length > 0 && <section><h2 className="mb-2 font-bold uppercase text-primary-dark">{cv.languages}</h2>{languageSkills.map((skill, i) => { const [, name, details] = value(skill, "name").split(":"); return <p key={i}>{name}: {(details ?? "").split("|")[0]}</p>; })}</section>}
            {plainSkills.length > 0 && <section><h2 className="mb-2 font-bold uppercase text-primary-dark">{cv.skills}</h2>{plainSkills.map((skill, i) => <p key={i}>{value(skill, "name")}</p>)}</section>}
          </aside>
          <div className="space-y-6">
            {value(sp ?? {}, "additionalInfo") && <section><h2 className="mb-2 font-bold uppercase text-primary-dark">{cv.summary}</h2><p className="whitespace-pre-line">{value(sp ?? {}, "additionalInfo")}</p></section>}
            {experiences.length > 0 && <section><h2 className="mb-3 font-bold uppercase text-primary-dark">{cv.experience}</h2>{experiences.map((item, i) => <div key={i} className="mb-4"><div className="flex justify-between gap-3 font-semibold"><span>{value(item, "position")}</span><span className="whitespace-nowrap text-xs font-normal">{dateText(value(item, "startDate"))} – {item.current ? cv.ongoing : dateText(value(item, "endDate"))}</span></div><p className="text-primary-dark">{[value(item, "company"), value(item, "location")].filter(Boolean).join(" · ")}</p><p className="whitespace-pre-line">{value(item, "description")}</p></div>)}</section>}
            {educations.length > 0 && <section><h2 className="mb-3 font-bold uppercase text-primary-dark">{cv.education}</h2>{educations.map((item, i) => <div key={i} className="mb-4"><div className="flex justify-between gap-3 font-semibold"><span>{value(item, "institution")}</span><span className="whitespace-nowrap text-xs font-normal">{dateText(value(item, "startDate"))} – {dateText(value(item, "endDate"))}</span></div><p>{[germanDegreeLabel(value(item, "degree")), value(item, "field")].filter(Boolean).join(" · ")}</p>{value(item, "gpa") && <p>{cv.grade}: {value(item, "gpa")}</p>}<p className="whitespace-pre-line">{value(item, "description")}</p></div>)}</section>}
            {certificates.length > 0 && <section><h2 className="mb-3 font-bold uppercase text-primary-dark">{cv.certificates}</h2>{certificates.map((item, i) => <p key={i} className="mb-1">{value(item, "name")} · {value(item, "issuer")} {dateText(value(item, "date"))}</p>)}</section>}
          </div>
        </div>
      </div>
    </div>
  </>;
}
