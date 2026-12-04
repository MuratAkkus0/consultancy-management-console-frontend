"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ApiApplication } from "@/lib/api/applications";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  requiredFieldErrors,
  type FieldErrors,
} from "@/lib/formErrors";

export interface AdvisorApplicationData {
  title: string;
  universityName: string;
  targetProgram: string;
  targetCity: string;
  status: "applied" | "accepted" | "rejected";
}

interface Props {
  students: { userId: string; firstName: string; lastName: string }[];
  editData?: ApiApplication;
  saving?: boolean;
  /** Saves the application; a rejected promise is shown in the form (per field when possible). */
  onSave: (studentId: string, data: AdvisorApplicationData) => Promise<void> | void;
  onClose: () => void;
}

const statusOptions = [
  { value: "applied" as const, label: "İnceleniyor" },
  { value: "accepted" as const, label: "Kabul" },
  { value: "rejected" as const, label: "Red" },
];

// The title is derived from the institution (or program), so its message is
// shown under the institution input.
const SHOWN_FIELDS = ["studentId", "title", "universityName", "targetProgram", "targetCity", "status"] as const;

const LABELS: Record<string, string> = {
  studentId: "Öğrenci",
  consultantId: "Danışman",
  title: "Başlık",
  universityName: "Kurum",
  targetProgram: "Program",
  targetCity: "Lokasyon",
  status: "Durum",
};

const inputClass = (invalid: boolean) =>
  `w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 ${fieldBorder(invalid)}`;

export default function AdvisorApplicationForm({ students, editData, saving, onSave, onClose }: Props) {
  const tf = useTranslations("formErrors");
  const [studentId, setStudentId] = useState("");
  const [universityName, setUniversityName] = useState(editData?.universityName ?? "");
  const [targetProgram, setTargetProgram] = useState(editData?.targetProgram ?? "");
  const [targetCity, setTargetCity] = useState(editData?.targetCity ?? "");
  const [status, setStatus] = useState<"applied" | "accepted" | "rejected">(editData?.status ?? "applied");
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

  const universityError = fieldErrors.universityName ?? fieldErrors.title;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = requiredFieldErrors(
      { studentId, universityName, targetProgram, targetCity },
      editData ? [] : ["studentId", "universityName", "targetProgram", "targetCity"],
      tf
    );
    setFieldErrors(missing);
    if (hasFieldErrors(missing)) {
      setError(tf("summary"));
      return;
    }
    setError("");
    const title = universityName.trim() || targetProgram.trim() || "Başvuru";
    try {
      await onSave(editData ? editData.studentId : studentId, {
        title,
        universityName: universityName.trim(),
        targetProgram: targetProgram.trim(),
        targetCity: targetCity.trim(),
        status,
      });
    } catch (err) {
      setFieldErrors(getFieldErrors(err, tf));
      setError(
        getFormErrorSummary(err, {
          t: tf,
          fallback: "Başvuru kaydedilemedi.",
          shownFields: editData ? SHOWN_FIELDS.filter((f) => f !== "studentId") : SHOWN_FIELDS,
          labels: LABELS,
        })
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{editData ? "Başvuruyu Düzenle" : "Yeni Başvuru"}</h2>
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
              <label htmlFor="app-studentId" className="block text-sm font-medium text-gray-700 mb-1">Öğrenci</label>
              <select
                id="app-studentId"
                value={studentId}
                onChange={(e) => { setStudentId(e.target.value); clearErrors("studentId"); }}
                required
                className={inputClass(!!fieldErrors.studentId)}
                {...fieldAria("app-studentId-error", fieldErrors.studentId)}
              >
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => <option key={s.userId} value={s.userId}>{s.firstName} {s.lastName}</option>)}
              </select>
              <FieldError id="app-studentId-error" message={fieldErrors.studentId} />
            </div>
          )}
          <div>
            <label htmlFor="app-universityName" className="block text-sm font-medium text-gray-700 mb-1">Kurum</label>
            <input
              id="app-universityName"
              type="text"
              value={universityName}
              onChange={(e) => { setUniversityName(e.target.value); clearErrors("universityName", "title"); }}
              required={!editData}
              className={inputClass(!!universityError)}
              {...fieldAria("app-universityName-error", universityError)}
              placeholder="Technical University of Munich"
            />
            <FieldError id="app-universityName-error" message={universityError} />
          </div>
          <div>
            <label htmlFor="app-targetProgram" className="block text-sm font-medium text-gray-700 mb-1">Program</label>
            <input
              id="app-targetProgram"
              type="text"
              value={targetProgram}
              onChange={(e) => { setTargetProgram(e.target.value); clearErrors("targetProgram", "title"); }}
              required={!editData}
              className={inputClass(!!fieldErrors.targetProgram)}
              {...fieldAria("app-targetProgram-error", fieldErrors.targetProgram)}
              placeholder="Data Science MSc"
            />
            <FieldError id="app-targetProgram-error" message={fieldErrors.targetProgram} />
          </div>
          <div>
            <label htmlFor="app-targetCity" className="block text-sm font-medium text-gray-700 mb-1">Lokasyon</label>
            <input
              id="app-targetCity"
              type="text"
              value={targetCity}
              onChange={(e) => { setTargetCity(e.target.value); clearErrors("targetCity"); }}
              required={!editData}
              className={inputClass(!!fieldErrors.targetCity)}
              {...fieldAria("app-targetCity-error", fieldErrors.targetCity)}
              placeholder="Münih"
            />
            <FieldError id="app-targetCity-error" message={fieldErrors.targetCity} />
          </div>
          <div>
            <label htmlFor="app-status" className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
            <select
              id="app-status"
              value={status}
              onChange={(e) => { setStatus(e.target.value as "applied" | "accepted" | "rejected"); clearErrors("status"); }}
              className={inputClass(!!fieldErrors.status)}
              {...fieldAria("app-status-error", fieldErrors.status)}
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <FieldError id="app-status-error" message={fieldErrors.status} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-60">{editData ? "Güncelle" : "Ekle"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
