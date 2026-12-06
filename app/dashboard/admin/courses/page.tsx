"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Edit, Trash2, UserCog, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { loadCourses } from "@/lib/courseStore";
import { deleteCourse } from "@/lib/api/courses";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CourseCard } from "@/components/dashboard/CourseCard";
import { ApiError } from "@/lib/api/client";
import type { ApiCourse } from "@/types/crm";
import PageTitle from "@/app/dashboard/_component/PageTitle";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const [deleteTarget, setDeleteTarget] = useState<ApiCourse | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<ApiCourse | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError("");
      loadCourses(page, limit)
        .then(({ data, total: t }) => {
          if (!cancelled) { setCourses(data); setTotal(t); }
        })
        .catch((e) => { if (!cancelled) setError(e instanceof ApiError ? e.message : "Kurslar yüklenemedi."); })
        .finally(() => { if (!cancelled) setLoading(false); });
    })();
    return () => { cancelled = true; };
  }, [page]);

  const totalPages = Math.ceil(total / limit);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCourse(deleteTarget.id);
      setDeleteTarget(null);
      setSuccessMsg("Kurs silindi.");
      setTimeout(() => setSuccessMsg(""), 3000);
      loadCourses(page, limit).then(({ data, total: t }) => { setCourses(data); setTotal(t); }).catch(() => {}).finally(() => setLoading(false));
    } catch (e) {
      setDeleteTarget(null);
      setError(e instanceof ApiError ? e.message : "Silme başarısız.");
    }
  };

  const handlePermanentDelete = async () => {
    if (!permanentDeleteTarget) return;
    try {
      const { permanentDeleteCourse } = await import("@/lib/api/courses");
      await permanentDeleteCourse(permanentDeleteTarget.id);
      setPermanentDeleteTarget(null);
      setSuccessMsg("Kurs kalıcı olarak silindi.");
      setTimeout(() => setSuccessMsg(""), 3000);
      loadCourses(page, limit).then(({ data, total: t }) => { setCourses(data); setTotal(t); }).catch(() => {}).finally(() => setLoading(false));
    } catch (e) {
      setPermanentDeleteTarget(null);
      setError(e instanceof ApiError ? e.message : "Kalıcı silme başarısız.");
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle
        title="Kurslar"
        description="Tüm kursları yönetin"
        helpKey="courses"
        action={
          <Link
            href="/dashboard/admin/courses/create"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-colors"
          >
            <Plus className="w-4 h-4" />
            Yeni Kurs
          </Link>
        }
      />

      {successMsg && (
        <div className="bg-green-50 text-green-700 text-sm font-medium px-4 py-3 rounded-xl">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : courses.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            Henüz kurs yok. İlk kursunuzu oluşturun.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left p-4 font-semibold text-gray-600">Kurs</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Danışman</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Seviye</th>
                  <th className="text-left p-4 font-semibold text-gray-600">Tarih</th>
                  <th className="text-left p-4 font-semibold text-gray-600">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {courses.map((course) => (
                  <tr key={course.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-gray-900">{course.courseName}</p>
                        {course.courseDescription && (
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                            {course.courseDescription}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      {course.consultant ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                          <UserCog className="w-3 h-3" />
                          {course.consultant.firstName} {course.consultant.lastName}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Atanmamış</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-gray-600">{course.level || "–"}</span>
                    </td>
                    <td className="p-4">
                      <span className="text-xs text-gray-500">
                        {course.startDate || "–"} {course.endDate ? `– ${course.endDate}` : ""}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1">
                        <Link
                          href={`/dashboard/admin/courses/${course.id}`}
                          className="p-1.5 hover:bg-primary-soft rounded-lg text-primary-dark"
                          title="Düzenle"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(course)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-gray-50">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                actions={
                  <>
                    <Link
                      href={`/dashboard/admin/courses/${course.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary-dark bg-primary-soft hover:bg-primary-light rounded-lg transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Düzenle
                    </Link>
                    <button
                      onClick={() => setDeleteTarget(course)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Sil
                    </button>
                  </>
                }
              />
            ))}
          </div>
          </>
        )}

        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-xs text-gray-500">
              Toplam {total} kurs • Sayfa {page}/{totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Önceki
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Sonraki <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Kursu Sil"
        message={`"${deleteTarget?.courseName}" kursunu silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        cancelLabel="İptal"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={!!permanentDeleteTarget}
        title="Kursu Kalıcı Olarak Sil"
        message={`"${permanentDeleteTarget?.courseName}" kursunu kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmLabel="Kalıcı Sil"
        cancelLabel="İptal"
        variant="danger"
        onConfirm={handlePermanentDelete}
        onCancel={() => setPermanentDeleteTarget(null)}
      />
    </div>
  );
}
