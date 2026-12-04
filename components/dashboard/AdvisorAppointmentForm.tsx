"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ApiAppointment } from "@/lib/api/appointments";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  requiredFieldErrors,
  type FieldErrors,
} from "@/lib/formErrors";

export interface AdvisorAppointmentData {
  studentId?: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  description?: string;
  appointmentType: "online" | "face_to_face";
  meetingLink?: string;
}

interface Props {
  students: { userId: string; firstName: string; lastName: string }[];
  editData?: ApiAppointment;
  saving?: boolean;
  /** Saves the appointment; a rejected promise is shown in the form (per field when possible). */
  onSave: (data: AdvisorAppointmentData) => Promise<void> | void;
  onClose: () => void;
}

const appointmentTypeOptions = [
  { value: "online" as const, label: "Online" },
  { value: "face_to_face" as const, label: "Yüz Yüze" },
];

// Fields with a message next to an input. scheduledAt is built from date +
// start time (shown under the date), durationMinutes from start + end time
// (shown under the end time).
const SHOWN_FIELDS = [
  "studentId",
  "title",
  "scheduledAt",
  "durationMinutes",
  "appointmentType",
  "meetingLink",
  "description",
] as const;

const LABELS: Record<string, string> = {
  studentId: "Öğrenci",
  consultantId: "Danışman",
  title: "Başlık",
  scheduledAt: "Tarih / Başlangıç",
  durationMinutes: "Süre",
  appointmentType: "Randevu Tipi",
  meetingLink: "Toplantı Linki",
  description: "Notlar",
};

const DURATION_MESSAGE = "Bitiş saati başlangıçtan en az 5 dakika, en fazla 8 saat sonra olmalı.";

const inputClass = (invalid: boolean) =>
  `w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 ${fieldBorder(invalid)}`;

const fmtHm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const fmtDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function AdvisorAppointmentForm({ students, editData, saving, onSave, onClose }: Props) {
  const tf = useTranslations("formErrors");
  const startD = editData ? new Date(editData.scheduledAt) : null;

  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState(editData?.title ?? "");
  const [date, setDate] = useState(startD ? fmtDay(startD) : "");
  const [startTime, setStartTime] = useState(startD ? fmtHm(startD) : "");
  const [endTime, setEndTime] = useState(
    editData && startD ? fmtHm(new Date(startD.getTime() + (editData.durationMinutes ?? 30) * 60000)) : ""
  );
  const [appointmentType, setAppointmentType] = useState<"online" | "face_to_face">(
    editData?.appointmentType ?? "online"
  );
  const [meetingLink, setMeetingLink] = useState(editData?.meetingLink ?? "");
  const [notes, setNotes] = useState(editData?.description ?? "");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // The user is fixing these fields; drop their stale messages.
  const clearErrors = (...fields: string[]) => {
    setFieldErrors((prev) => {
      if (!fields.some((f) => f in prev)) return prev;
      const next = { ...prev };
      for (const f of fields) delete next[f];
      return next;
    });
  };

  const dateError = fieldErrors.date ?? fieldErrors.scheduledAt;
  const startError = fieldErrors.startTime;
  const endError = fieldErrors.endTime ?? fieldErrors.durationMinutes;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = requiredFieldErrors(
      { studentId, title, date, startTime, endTime },
      editData ? ["title", "date", "startTime", "endTime"] : ["studentId", "title", "date", "startTime", "endTime"],
      tf
    );
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
    if (!missing.date && !missing.startTime && !missing.endTime) {
      if (Number.isNaN(start.getTime())) {
        missing.date = tf("rules.invalid_datetime");
      } else if (!Number.isFinite(durationMinutes) || durationMinutes < 5 || durationMinutes > 480) {
        missing.endTime = DURATION_MESSAGE;
      }
    }
    setFieldErrors(missing);
    if (hasFieldErrors(missing)) {
      setError(tf("summary"));
      return;
    }
    setError("");

    try {
      await onSave({
        ...(editData ? {} : { studentId }),
        title: title.trim(),
        scheduledAt: start.toISOString(),
        durationMinutes,
        appointmentType,
        ...(appointmentType === "online" && meetingLink.trim() ? { meetingLink: meetingLink.trim() } : {}),
        ...(notes.trim() ? { description: notes.trim() } : {}),
      });
    } catch (err) {
      setFieldErrors(getFieldErrors(err, tf));
      setError(
        getFormErrorSummary(err, {
          t: tf,
          fallback: "Randevu kaydedilemedi.",
          shownFields: appointmentType === "online" ? SHOWN_FIELDS : SHOWN_FIELDS.filter((f) => f !== "meetingLink"),
          labels: LABELS,
        })
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{editData ? "Randevuyu Düzenle" : "Yeni Randevu"}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          {error && (
            <div role="alert" className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
              {error}
            </div>
          )}
          {!editData && (
            <div>
              <label htmlFor="apt-studentId" className="block text-sm font-medium text-gray-700 mb-1">Öğrenci</label>
              <select
                id="apt-studentId"
                value={studentId}
                onChange={(e) => { setStudentId(e.target.value); clearErrors("studentId"); }}
                required
                className={inputClass(!!fieldErrors.studentId)}
                {...fieldAria("apt-studentId-error", fieldErrors.studentId)}
              >
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => <option key={s.userId} value={s.userId}>{s.firstName} {s.lastName}</option>)}
              </select>
              <FieldError id="apt-studentId-error" message={fieldErrors.studentId} />
            </div>
          )}
          <div>
            <label htmlFor="apt-title" className="block text-sm font-medium text-gray-700 mb-1">Başlık</label>
            <input
              id="apt-title"
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); clearErrors("title"); }}
              required
              className={inputClass(!!fieldErrors.title)}
              {...fieldAria("apt-title-error", fieldErrors.title)}
              placeholder="Görüşme başlığı"
            />
            <FieldError id="apt-title-error" message={fieldErrors.title} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label htmlFor="apt-date" className="block text-sm font-medium text-gray-700 mb-1">Tarih</label>
              <input
                id="apt-date"
                type="date"
                value={date}
                onChange={(e) => { setDate(e.target.value); clearErrors("date", "scheduledAt"); }}
                required
                className={inputClass(!!dateError)}
                {...fieldAria("apt-date-error", dateError)}
              />
              <FieldError id="apt-date-error" message={dateError} />
            </div>
            <div>
              <label htmlFor="apt-startTime" className="block text-sm font-medium text-gray-700 mb-1">Başlangıç</label>
              <input
                id="apt-startTime"
                type="time"
                value={startTime}
                onChange={(e) => { setStartTime(e.target.value); clearErrors("startTime", "date", "scheduledAt", "endTime", "durationMinutes"); }}
                required
                className={inputClass(!!startError)}
                {...fieldAria("apt-startTime-error", startError)}
              />
              <FieldError id="apt-startTime-error" message={startError} />
            </div>
            <div>
              <label htmlFor="apt-endTime" className="block text-sm font-medium text-gray-700 mb-1">Bitiş</label>
              <input
                id="apt-endTime"
                type="time"
                value={endTime}
                onChange={(e) => { setEndTime(e.target.value); clearErrors("endTime", "durationMinutes"); }}
                min={startTime || undefined}
                required
                className={inputClass(!!endError)}
                {...fieldAria("apt-endTime-error", endError)}
              />
              <FieldError id="apt-endTime-error" message={endError} />
            </div>
          </div>
          <div>
            <label htmlFor="apt-appointmentType" className="block text-sm font-medium text-gray-700 mb-1">Randevu Tipi</label>
            <select
              id="apt-appointmentType"
              value={appointmentType}
              onChange={(e) => { setAppointmentType(e.target.value as "online" | "face_to_face"); clearErrors("appointmentType", "meetingLink"); }}
              className={inputClass(!!fieldErrors.appointmentType)}
              {...fieldAria("apt-appointmentType-error", fieldErrors.appointmentType)}
            >
              {appointmentTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <FieldError id="apt-appointmentType-error" message={fieldErrors.appointmentType} />
          </div>
          {appointmentType === "online" && (
            <div>
              <label htmlFor="apt-meetingLink" className="block text-sm font-medium text-gray-700 mb-1">Toplantı Linki</label>
              <input
                id="apt-meetingLink"
                type="url"
                value={meetingLink}
                onChange={(e) => { setMeetingLink(e.target.value); clearErrors("meetingLink"); }}
                className={inputClass(!!fieldErrors.meetingLink)}
                {...fieldAria("apt-meetingLink-error", fieldErrors.meetingLink)}
                placeholder="https://..."
              />
              <FieldError id="apt-meetingLink-error" message={fieldErrors.meetingLink} />
            </div>
          )}
          <div>
            <label htmlFor="apt-description" className="block text-sm font-medium text-gray-700 mb-1">Notlar</label>
            <textarea
              id="apt-description"
              value={notes}
              onChange={(e) => { setNotes(e.target.value); clearErrors("description"); }}
              rows={2}
              className={inputClass(!!fieldErrors.description)}
              {...fieldAria("apt-description-error", fieldErrors.description)}
              placeholder="Randevu notları..."
            />
            <FieldError id="apt-description-error" message={fieldErrors.description} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-60">{editData ? "Güncelle" : "Oluştur"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
