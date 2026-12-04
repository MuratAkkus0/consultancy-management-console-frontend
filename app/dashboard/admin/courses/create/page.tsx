"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Save, Loader2 } from "lucide-react";
import { createCourse } from "@/lib/api/courses";
import { getConsultants } from "@/lib/api/users";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  omitBlank,
  requiredFieldErrors,
  type FieldErrors,
} from "@/lib/formErrors";
import type { CreateCourseBody } from "@/types/crm";
import PageTitle from "@/app/dashboard/_component/PageTitle";

interface ConsultantOption {
  id: string;
  firstName: string;
  lastName: string;
}

const FIELDS = ["courseName", "consultantId", "level", "startDate", "endDate", "schedule", "courseDescription"] as const;

const LABELS: Record<string, string> = {
  courseName: "Kurs Adı",
  consultantId: "Danışman",
  level: "Seviye",
  startDate: "Başlangıç Tarihi",
  endDate: "Bitiş Tarihi",
  schedule: "Program / Schedule",
  courseDescription: "Açıklama",
};

const inputClass = (invalid: boolean) =>
  `w-full px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${fieldBorder(invalid)}`;

export default function CreateCoursePage() {
  const router = useRouter();
  const tf = useTranslations("formErrors");
  const [form, setForm] = useState<CreateCourseBody>({
    courseName: "",
    courseDescription: "",
    consultantId: "",
    startDate: "",
    endDate: "",
    schedule: "",
    level: "",
  });
  const [consultants, setConsultants] = useState<ConsultantOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingConsultants, setLoadingConsultants] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    getConsultants()
      .then((data) =>
        setConsultants(data.map((c) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName })))
      )
      .catch(() => setConsultants([]))
      .finally(() => setLoadingConsultants(false));
  }, []);

  const handleChange = (key: keyof CreateCourseBody, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // The user is fixing this field; drop its stale message.
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = requiredFieldErrors(form, ["courseName"], tf);
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      missing.endDate = tf("endBeforeStart");
    }
    setFieldErrors(missing);
    if (hasFieldErrors(missing)) {
      setError(tf("summary"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      // Empty optional fields are left out: the API reads "" as a value and
      // would reject it as an invalid consultant or date.
      await createCourse({ ...omitBlank(form), courseName: form.courseName.trim() });
      router.push("/dashboard/admin/courses");
    } catch (e) {
      setFieldErrors(getFieldErrors(e, tf));
      setError(
        getFormErrorSummary(e, { t: tf, fallback: "Kurs oluşturulamadı.", shownFields: FIELDS, labels: LABELS })
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageTitle
        backHref="/dashboard/admin/courses"
        title="Yeni Kurs Oluştur"
        description="Öğrenciler için yeni bir kurs ayarlayın"
        helpKey="coursesCreate"
      />

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="courseName" className="block text-sm font-medium text-gray-700 mb-1">Kurs Adı *</label>
            <input
              type="text"
              id="courseName"
              required
              value={form.courseName}
              onChange={(e) => handleChange("courseName", e.target.value)}
              className={inputClass(!!fieldErrors.courseName)}
              {...fieldAria("courseName-error", fieldErrors.courseName)}
              placeholder="Örn: Almanca A1 Başlangıç"
            />
            <FieldError id="courseName-error" message={fieldErrors.courseName} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Danışman</label>
            {loadingConsultants ? (
              <div className="flex items-center gap-2 px-4 py-2 text-sm text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" /> Yükleniyor...
              </div>
            ) : (
              <select
                value={form.consultantId || ""}
                onChange={(e) => handleChange("consultantId", e.target.value)}
                className={inputClass(!!fieldErrors.consultantId)}
                {...fieldAria("consultantId-error", fieldErrors.consultantId)}
              >
                <option value="">Danışman seçin...</option>
                {consultants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            )}
            <FieldError id="consultantId-error" message={fieldErrors.consultantId} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seviye</label>
            <input
              type="text"
              value={form.level || ""}
              onChange={(e) => handleChange("level", e.target.value)}
              className={inputClass(!!fieldErrors.level)}
              {...fieldAria("level-error", fieldErrors.level)}
              placeholder="Örn: A1, B2, IELTS"
            />
            <FieldError id="level-error" message={fieldErrors.level} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Tarihi</label>
            <input
              type="date"
              value={form.startDate || ""}
              onChange={(e) => handleChange("startDate", e.target.value)}
              className={inputClass(!!fieldErrors.startDate)}
              {...fieldAria("startDate-error", fieldErrors.startDate)}
            />
            <FieldError id="startDate-error" message={fieldErrors.startDate} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş Tarihi</label>
            <input
              type="date"
              value={form.endDate || ""}
              onChange={(e) => handleChange("endDate", e.target.value)}
              className={inputClass(!!fieldErrors.endDate)}
              {...fieldAria("endDate-error", fieldErrors.endDate)}
            />
            <FieldError id="endDate-error" message={fieldErrors.endDate} />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Program / Schedule</label>
            <input
              type="text"
              value={form.schedule || ""}
              onChange={(e) => handleChange("schedule", e.target.value)}
              className={inputClass(!!fieldErrors.schedule)}
              {...fieldAria("schedule-error", fieldErrors.schedule)}
              placeholder="Örn: Pazartesi-Cuma 18:00-20:00"
            />
            <FieldError id="schedule-error" message={fieldErrors.schedule} />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
            <textarea
              rows={3}
              value={form.courseDescription || ""}
              onChange={(e) => handleChange("courseDescription", e.target.value)}
              className={inputClass(!!fieldErrors.courseDescription)}
              {...fieldAria("courseDescription-error", fieldErrors.courseDescription)}
              placeholder="Kurs açıklaması..."
            />
            <FieldError id="courseDescription-error" message={fieldErrors.courseDescription} />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <Link
            href="/dashboard/admin/courses"
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            İptal
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Kurs Oluştur
          </button>
        </div>
      </form>
    </div>
  );
}
