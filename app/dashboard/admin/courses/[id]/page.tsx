"use client";

import { maskedPassport } from "@/lib/passport";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Save, Users, UserCog, Plus, X, ExternalLink,
  Search, Loader2, Trash2, Link as LinkIcon,
} from "lucide-react";
import { loadCourseById } from "@/lib/courseStore";
import {
  updateCourse, enrollStudent, unenrollStudent, deleteCourse,
} from "@/lib/api/courses";
import { getAllStudents } from "@/lib/adminStore";
import { getConsultants } from "@/lib/api/users";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  requiredFieldErrors,
  type FieldErrors,
} from "@/lib/formErrors";
import type { ApiCourse } from "@/types/crm";
import PageTitle from "@/app/dashboard/_component/PageTitle";

const EDIT_FIELDS = [
  "courseName", "level", "startDate", "endDate", "schedule", "courseDescription", "consultantNotes",
] as const;

const LABELS: Record<string, string> = {
  courseName: "Kurs Adı",
  level: "Seviye",
  startDate: "Başlangıç",
  endDate: "Bitiş",
  schedule: "Program / Schedule",
  courseDescription: "Açıklama",
  consultantNotes: "Danışman Notları",
  consultantId: "Danışman",
  meetingLink: "Toplantı Linki",
};

const editInputClass = (invalid: boolean) =>
  `w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${fieldBorder(invalid)}`;

export default function CourseDetailPage() {
  const tf = useTranslations("formErrors");
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;

  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    courseName: "",
    courseDescription: "",
    level: "",
    startDate: "",
    endDate: "",
    schedule: "",
    consultantId: "",
    consultantNotes: "",
    meetingLink: "",
  });
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [consultants, setConsultants] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [students, setStudents] = useState<Array<{ id: string; userId: string; firstName: string; lastName: string; email: string; passportNumberLast4: string; passportNumberSet: boolean }>>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [studentSearch, setStudentSearch] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadCourseById(courseId);
        if (cancelled) return;
        setCourse(data);
        setForm({
          courseName: data.courseName || "",
          courseDescription: data.courseDescription || "",
          level: data.level || "",
          startDate: data.startDate || "",
          endDate: data.endDate || "",
          schedule: data.schedule || "",
          consultantId: data.consultantId || "",
          consultantNotes: data.consultantNotes || "",
          meetingLink: data.meetingLink || "",
        });
      } catch (e) {
        if (!cancelled) setError(getFormErrorSummary(e, { fallback: "Kurs yüklenemedi." }));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    getConsultants()
      .then((data) => {
        if (!cancelled) setConsultants(data.map((c) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName })));
      })
      .catch(() => {});
    getAllStudents()
      .then((data) => {
        if (!cancelled)         setStudents(data.map((s) => ({
          id: s.id, userId: s.userId,
          firstName: s.preInterview.firstName,
          lastName: s.preInterview.lastName,
          email: s.preInterview.email,
          passportNumberLast4: s.preInterview.passportNumberLast4 ?? "",
          passportNumberSet: s.preInterview.passportNumberSet ?? false,
        })));
      })
      .catch(() => { if (!cancelled) setStudents([]); })
      .finally(() => { if (!cancelled) setLoadingStudents(false); });
    return () => { cancelled = true; };
  }, [courseId]);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const refreshCourse = async () => {
    const data = await loadCourseById(courseId);
    setCourse(data);
    setForm({
      courseName: data.courseName || "",
      courseDescription: data.courseDescription || "",
      level: data.level || "",
      startDate: data.startDate || "",
      endDate: data.endDate || "",
      schedule: data.schedule || "",
      consultantId: data.consultantId || "",
      consultantNotes: data.consultantNotes || "",
      meetingLink: data.meetingLink || "",
    });
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c = course as unknown as Record<string, any> | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const enrolledList: any[] = c?.enrollments || c?.students || c?.members || c?.courseStudents || [];

  const enrolledStudentIds = new Set(
    enrolledList.map((e: Record<string, unknown>) => (e.studentId || e.userId) as string).filter(Boolean)
  );

  interface EnrolledDisplay {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    passportNumberLast4: string;
    passportNumberSet: boolean;
  }

  const enrolledStudents: EnrolledDisplay[] = enrolledList
    .map((e: Record<string, unknown>) => {
      const uid = (e.studentId || e.userId) as string;
      const s = (e.student as Record<string, unknown>) || {};
      if (s.firstName) {
        return {
          id: (s.id as string) ?? uid,
          userId: uid,
          firstName: s.firstName as string,
          lastName: s.lastName as string,
          email: (s.email as string) ?? "",
          passportNumberLast4: (s.passportNumberLast4 as string) ?? "",
          passportNumberSet: (s.passportNumberSet as boolean) ?? false,
        };
      }
      const found = students.find((sp) => sp.userId === uid || sp.id === uid);
      if (found) {
        return { id: found.id, userId: found.userId, firstName: found.firstName, lastName: found.lastName, email: found.email, passportNumberLast4: found.passportNumberLast4, passportNumberSet: found.passportNumberSet };
      }
      return { id: uid, userId: uid, firstName: "Bilinmeyen", lastName: "Öğrenci", email: "", passportNumberLast4: "", passportNumberSet: false };
    })
    .filter((e): e is EnrolledDisplay => e !== null);

  const availableStudents = students.filter(
    (s) =>
      !enrolledStudentIds.has(s.userId) && !enrolledStudentIds.has(s.id) &&
      (studentSearch === "" ||
        `${s.firstName.toLowerCase()} ${s.lastName.toLowerCase()}`.includes(studentSearch.toLowerCase()) ||
        s.email.toLowerCase().includes(studentSearch.toLowerCase()))
  );

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSaveCourse = async () => {
    const missing = requiredFieldErrors(form, ["courseName"], tf);
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      missing.endDate = tf("endBeforeStart");
    }
    setFieldErrors(missing);
    if (hasFieldErrors(missing)) {
      setError(tf("summary"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateCourse(courseId, {
        courseName: form.courseName.trim(),
        courseDescription: form.courseDescription || undefined,
        level: form.level || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        schedule: form.schedule || undefined,
        consultantId: form.consultantId || undefined,
        consultantNotes: form.consultantNotes || undefined,
        meetingLink: form.meetingLink || undefined,
      });
      setEditing(false);
      await refreshCourse();
      showSuccess("Kurs güncellendi.");
    } catch (e) {
      setFieldErrors(getFieldErrors(e, tf));
      setError(
        getFormErrorSummary(e, { t: tf, fallback: "Güncelleme başarısız.", shownFields: EDIT_FIELDS, labels: LABELS })
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMeetingLink = async () => {
    setSaving(true);
    setError("");
    try {
      await updateCourse(courseId, {
        courseName: course?.courseName || "",
        meetingLink: form.meetingLink || undefined,
      });
      await refreshCourse();
      showSuccess("Toplantı linki güncellendi.");
    } catch (e) {
      setFieldErrors(getFieldErrors(e, tf));
      setError(
        getFormErrorSummary(e, { t: tf, fallback: "Güncelleme başarısız.", shownFields: ["meetingLink"], labels: LABELS })
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEnroll = async (profileId: string, userId: string) => {
    try {
      await enrollStudent(courseId, profileId);
      const refreshed = await loadCourseById(courseId);
      setCourse(refreshed);
      showSuccess("Öğrenci kursa eklendi.");
    } catch (e) {
      console.error("[enroll] FAILED:", e);
      setError(getFormErrorSummary(e, { t: tf, fallback: "Öğrenci eklenemedi.", labels: LABELS }));
    }
  };

  const handleUnenroll = async (profileId: string, userId: string) => {
    try {
      await unenrollStudent(courseId, profileId);
      const refreshed = await loadCourseById(courseId);
      setCourse(refreshed);
      showSuccess("Öğrenci kurstan çıkarıldı.");
    } catch (e) {
      console.error("[unenroll] FAILED:", e);
      setError(getFormErrorSummary(e, { t: tf, fallback: "Öğrenci çıkarılamadı.", labels: LABELS }));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCourse(courseId);
      setDeleteTarget(false);
      router.push("/dashboard/admin/courses");
    } catch (e) {
      setDeleteTarget(false);
      setError(getFormErrorSummary(e, { t: tf, fallback: "Silme başarısız.", labels: LABELS }));
    }
  };

  const handleAssignConsultant = async (consultantId: string) => {
    try {
      await updateCourse(courseId, { consultantId: consultantId || undefined });
      setForm((prev) => ({ ...prev, consultantId }));
      await refreshCourse();
      showSuccess("Danışman atandı.");
    } catch (e) {
      setError(getFormErrorSummary(e, { t: tf, fallback: "Danışman atanamadı.", labels: LABELS }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-gray-500">Kurs bulunamadı.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle
        backHref="/dashboard/admin/courses"
        title={course.courseName}
        description={course.consultant ? `Danışman: ${course.consultant.firstName} ${course.consultant.lastName}` : undefined}
        helpKey="coursesDetail"
      />

      {successMsg && (
        <div className="bg-green-50 text-green-700 text-sm font-medium px-4 py-3 rounded-xl">
          {successMsg}
        </div>
      )}

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Kurs Bilgileri */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-900">Kurs Detayları</h2>
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="text-sm text-primary-dark hover:text-brand-700 font-medium"
            >
              Düzenle
            </button>
          ) : (
            <button
              onClick={handleSaveCourse}
              disabled={saving}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Kaydet
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-500 mb-1">Kurs Adı</label>
            {editing ? (
              <input
                type="text"
                value={form.courseName}
                onChange={(e) => updateField("courseName", e.target.value)}
                className={editInputClass(!!fieldErrors.courseName)}
                {...fieldAria("courseName-error", fieldErrors.courseName)}
              />
            ) : (
              <p className="text-sm font-medium text-gray-900">{course.courseName}</p>
            )}
            {editing && <FieldError id="courseName-error" message={fieldErrors.courseName} />}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Seviye</label>
            {editing ? (
              <input
                type="text"
                value={form.level}
                onChange={(e) => updateField("level", e.target.value)}
                className={editInputClass(!!fieldErrors.level)}
                {...fieldAria("level-error", fieldErrors.level)}
                placeholder="A1, B2, IELTS..."
              />
            ) : (
              <p className="text-sm text-gray-900">{course.level || "–"}</p>
            )}
            {editing && <FieldError id="level-error" message={fieldErrors.level} />}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Başlangıç</label>
            {editing ? (
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => updateField("startDate", e.target.value)}
                className={editInputClass(!!fieldErrors.startDate)}
                {...fieldAria("startDate-error", fieldErrors.startDate)}
              />
            ) : (
              <p className="text-sm text-gray-900">{course.startDate || "–"}</p>
            )}
            {editing && <FieldError id="startDate-error" message={fieldErrors.startDate} />}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Bitiş</label>
            {editing ? (
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => updateField("endDate", e.target.value)}
                className={editInputClass(!!fieldErrors.endDate)}
                {...fieldAria("endDate-error", fieldErrors.endDate)}
              />
            ) : (
              <p className="text-sm text-gray-900">{course.endDate || "–"}</p>
            )}
            {editing && <FieldError id="endDate-error" message={fieldErrors.endDate} />}
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-500 mb-1">Program / Schedule</label>
            {editing ? (
              <input
                type="text"
                value={form.schedule}
                onChange={(e) => updateField("schedule", e.target.value)}
                className={editInputClass(!!fieldErrors.schedule)}
                {...fieldAria("schedule-error", fieldErrors.schedule)}
                placeholder="Pazartesi-Cuma 18:00-20:00"
              />
            ) : (
              <p className="text-sm text-gray-900">{course.schedule || "–"}</p>
            )}
            {editing && <FieldError id="schedule-error" message={fieldErrors.schedule} />}
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-500 mb-1">Açıklama</label>
            {editing ? (
              <textarea
                rows={2}
                value={form.courseDescription}
                onChange={(e) => updateField("courseDescription", e.target.value)}
                className={editInputClass(!!fieldErrors.courseDescription)}
                {...fieldAria("courseDescription-error", fieldErrors.courseDescription)}
              />
            ) : (
              <p className="text-sm text-gray-600">{course.courseDescription || "–"}</p>
            )}
            {editing && <FieldError id="courseDescription-error" message={fieldErrors.courseDescription} />}
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-500 mb-1">Danışman Notları</label>
            {editing ? (
              <textarea
                rows={2}
                value={form.consultantNotes}
                onChange={(e) => updateField("consultantNotes", e.target.value)}
                className={editInputClass(!!fieldErrors.consultantNotes)}
                {...fieldAria("consultantNotes-error", fieldErrors.consultantNotes)}
              />
            ) : (
              <p className="text-sm text-gray-600">{course.consultantNotes || "–"}</p>
            )}
            {editing && <FieldError id="consultantNotes-error" message={fieldErrors.consultantNotes} />}
          </div>
        </div>
      </div>

      {/* Danışman Atama */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <UserCog className="w-5 h-5 text-primary" />
          Danışman
        </h2>
        <div className="flex items-center gap-3">
          <select
            value={form.consultantId}
            onChange={(e) => handleAssignConsultant(e.target.value)}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Danışman seçin...</option>
            {consultants.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} {c.lastName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Toplantı Linki */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <LinkIcon className="w-5 h-5 text-primary" />
          Toplantı Linki
        </h2>
        <div className="flex items-center gap-3">
          <input
            type="url"
            value={form.meetingLink}
            onChange={(e) => updateField("meetingLink", e.target.value)}
            placeholder="https://zoom.us/j/..."
            className={`flex-1 px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 ${fieldBorder(!!fieldErrors.meetingLink)}`}
            {...fieldAria("meetingLink-error", fieldErrors.meetingLink)}
          />
          <button
            onClick={handleSaveMeetingLink}
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Kaydet
          </button>
        </div>
        <FieldError id="meetingLink-error" message={fieldErrors.meetingLink} />
        {course.meetingLink && (
          <a
            href={course.meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary-dark hover:underline inline-flex items-center gap-1"
          >
            {course.meetingLink} <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Kayıtlı Öğrenciler */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Kayıtlı Öğrenciler ({enrolledStudents.length})
          </h2>
        </div>

        {loadingStudents ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : enrolledStudents.length === 0 ? (
          <div className="p-6 text-center text-gray-400 text-sm">
            Henüz öğrenci kaydı yok.
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {enrolledStudents.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4 hover:bg-gray-50">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {s.firstName} {s.lastName}
                  </p>
                  <p className="text-xs text-gray-400">{s.email || "–"}</p>
                  {s.passportNumberSet && (
                    <p className="text-xs text-gray-400">Pasaport: {maskedPassport(s.passportNumberLast4, s.passportNumberSet)}</p>
                  )}
                </div>
                <button
                  onClick={() => handleUnenroll(s.id, s.userId)}
                  className="p-1 hover:bg-red-50 rounded text-red-400 hover:text-red-600"
                  title="Kurstan çıkar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Öğrenci Ekle */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          Öğrenci Ekle
        </h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Öğrenci adı veya email ile ara..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        {loadingStudents ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : availableStudents.length === 0 ? (
          <div className="p-4 text-center text-gray-400 text-sm">
            {students.length === 0
              ? "Sistemde öğrenci bulunamadı."
              : "Tüm öğrenciler zaten kayıtlı."}
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {availableStudents.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-700">
                    {s.firstName} {s.lastName}
                  </p>
                  <p className="text-xs text-gray-400">{s.email || "–"}</p>
                  {s.passportNumberSet && (
                    <p className="text-xs text-gray-400">Pasaport: {maskedPassport(s.passportNumberLast4, s.passportNumberSet)}</p>
                  )}
                </div>
                <button
                  onClick={() => handleEnroll(s.id, s.userId)}
                  className="p-1 hover:bg-green-50 rounded text-green-500 hover:text-green-700"
                  title="Kursa ekle"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sil */}
      <div className="bg-white rounded-xl border border-red-100 shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-red-700">Tehlikeli Bölge</h3>
            <p className="text-sm text-gray-500 mt-1">Bu kursu silmek istediğinizden emin misiniz?</p>
          </div>
          <button
            onClick={() => setDeleteTarget(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Kursu Sil
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget}
        title="Kursu Sil"
        message={`"${course.courseName}" kursunu silmek istediğinize emin misiniz?`}
        confirmLabel="Sil"
        cancelLabel="İptal"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(false)}
      />
    </div>
  );
}
