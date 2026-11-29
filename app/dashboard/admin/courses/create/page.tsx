"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Save, Loader2 } from "lucide-react";
import { createCourse } from "@/lib/api/courses";
import { getConsultants } from "@/lib/api/users";
import { ApiError } from "@/lib/api/client";
import type { CreateCourseBody } from "@/types/crm";
import PageTitle from "@/app/dashboard/_component/PageTitle";

interface ConsultantOption {
  id: string;
  firstName: string;
  lastName: string;
}

export default function CreateCoursePage() {
  const router = useRouter();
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await createCourse(form);
      router.push("/dashboard/admin/courses");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Kurs oluşturulamadı.");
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
        <div className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Kurs Adı *</label>
            <input
              type="text"
              required
              value={form.courseName}
              onChange={(e) => handleChange("courseName", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Örn: Almanca A1 Başlangıç"
            />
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
                className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Danışman seçin...</option>
                {consultants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seviye</label>
            <input
              type="text"
              value={form.level || ""}
              onChange={(e) => handleChange("level", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Örn: A1, B2, IELTS"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Tarihi</label>
            <input
              type="date"
              value={form.startDate || ""}
              onChange={(e) => handleChange("startDate", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş Tarihi</label>
            <input
              type="date"
              value={form.endDate || ""}
              onChange={(e) => handleChange("endDate", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Program / Schedule</label>
            <input
              type="text"
              value={form.schedule || ""}
              onChange={(e) => handleChange("schedule", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Örn: Pazartesi-Cuma 18:00-20:00"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
            <textarea
              rows={3}
              value={form.courseDescription || ""}
              onChange={(e) => handleChange("courseDescription", e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Kurs açıklaması..."
            />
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
