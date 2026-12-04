"use client";

import { useState, useEffect } from "react";
import { GraduationCap, Clock, Calendar, Users, ExternalLink, Save, Link as LinkIcon, Loader2 } from "lucide-react";
import { loadMyCourses } from "@/lib/courseStore";
import { updateCourse } from "@/lib/api/courses";
import { ApiError } from "@/lib/api/client";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import { getFieldErrors, getFormErrorSummary } from "@/lib/formErrors";
import type { ApiCourse } from "@/types/crm";
import PageTitle from "@/app/dashboard/_component/PageTitle";

const LINK_LABELS: Record<string, string> = { meetingLink: "Toplantı Linki" };

export default function AdvisorCoursesPage() {
  const tf = useTranslations("formErrors");
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingLink, setEditingLink] = useState<string | null>(null);
  const [linkValue, setLinkValue] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    loadMyCourses(1, 100)
      .then((res) => setCourses(res.data))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Kurslar yüklenemedi."))
      .finally(() => setLoading(false));
  }, []);

  const startEditLink = (course: ApiCourse) => {
    setEditingLink(course.id);
    setLinkValue(course.meetingLink || "");
    setLinkError("");
  };

  const handleSaveLink = async (courseId: string) => {
    const link = linkValue.trim();
    // The API only accepts a full URL here; an empty value cannot be saved.
    if (!link) {
      setLinkError(tf("rules.required"));
      return;
    }
    setSavingLink(true);
    setError("");
    setLinkError("");
    try {
      await updateCourse(courseId, { meetingLink: link });
      setCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, meetingLink: link } : c))
      );
      setEditingLink(null);
      setSuccessMsg("Toplantı linki güncellendi.");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      const fieldErrors = getFieldErrors(e, tf);
      setLinkError(fieldErrors.meetingLink ?? "");
      setError(
        fieldErrors.meetingLink
          ? ""
          : getFormErrorSummary(e, { t: tf, fallback: "Güncelleme başarısız.", shownFields: ["meetingLink"], labels: LINK_LABELS })
      );
    } finally {
      setSavingLink(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Kurslarım" description="Size atanmış kurslar" helpKey="advisorCourses" />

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

      {courses.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Henüz size atanmış kurs yok.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-all"
            >
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{course.courseName}</h3>
                  {course.level && (
                    <p className="text-gray-500 text-sm">{course.level}</p>
                  )}
                  {course.courseDescription && (
                    <p className="text-xs text-gray-400 mt-1">{course.courseDescription}</p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 bg-green-100 text-green-700 rounded-full">
                  <GraduationCap className="w-3 h-3" />
                  Aktif
                </span>
              </div>

              <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-500">
                {course.startDate && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {course.startDate}{course.endDate ? ` - ${course.endDate}` : ""}
                  </span>
                )}
                {course.schedule && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {course.schedule}
                  </span>
                )}
                {course.enrollments && (
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {course.enrollments.length} öğrenci
                  </span>
                )}
              </div>

              {course.enrollments && course.enrollments.length > 0 && (
                <div className="mt-4 border-t border-gray-100 pt-4">
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Kayıtlı Öğrenciler
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {course.enrollments.map((enr) => (
                      <span key={enr.studentId} className="inline-flex items-center px-2.5 py-1 bg-orange-50 text-orange-700 rounded-md text-xs font-medium">
                        {enr.student ? `${enr.student.firstName} ${enr.student.lastName}` : enr.studentId.slice(0, 8)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Meeting Link — sadece burası düzenlenebilir */}
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <LinkIcon className="w-4 h-4 text-gray-400 shrink-0" />
                    {editingLink === course.id ? (
                      <input
                        type="url"
                        value={linkValue}
                        onChange={(e) => { setLinkValue(e.target.value); setLinkError(""); }}
                        placeholder="https://zoom.us/j/..."
                        aria-label="Toplantı Linki"
                        className={`flex-1 px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${fieldBorder(!!linkError)}`}
                        {...fieldAria(`meetingLink-${course.id}-error`, linkError)}
                        autoFocus
                      />
                    ) : (
                      <span className="text-sm text-gray-600 truncate">
                        {course.meetingLink || (
                          <span className="italic text-gray-400">Toplantı linki henüz eklenmemiş</span>
                        )}
                      </span>
                    )}
                  </div>
                  {editingLink === course.id ? (
                    <button
                      onClick={() => handleSaveLink(course.id)}
                      disabled={savingLink}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600 disabled:opacity-50"
                    >
                      {savingLink ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Kaydet
                    </button>
                  ) : (
                    <button
                      onClick={() => startEditLink(course)}
                      className="shrink-0 text-xs text-orange-600 hover:text-orange-700 font-medium"
                    >
                      Düzenle
                    </button>
                  )}
                </div>
                {editingLink === course.id && (
                  <FieldError id={`meetingLink-${course.id}-error`} message={linkError} />
                )}
                {course.meetingLink && editingLink !== course.id && (
                  <a
                    href={course.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" /> Toplantıyı aç
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
