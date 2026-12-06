"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "@/i18n/client";
import { getAppointments, createAppointment, updateAppointment, deleteAppointment, type ApiAppointment } from "@/lib/api/appointments";
import { getMyAssignments } from "@/lib/api/assignments";
import { getMe } from "@/lib/api/me";
import AdvisorAppointmentForm from "@/components/dashboard/AdvisorAppointmentForm";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ApiError } from "@/lib/api/client";
import { toast, Toaster } from "@/components/Toast";
import { Plus, Pencil, CalendarCheck, Trash2 } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import FilterStats from "@/app/dashboard/_component/FilterStats";

const statusDot: Record<string, string> = {
  upcoming: "bg-emerald-400",
  completed: "bg-gray-300",
  cancelled: "bg-red-400",
};

const statusBadge: Record<string, string> = {
  upcoming: "bg-emerald-50 text-emerald-600",
  completed: "bg-gray-50 text-gray-500",
  cancelled: "bg-red-50 text-red-500",
};

const statusLabels: Record<string, string> = {
  upcoming: "Yaklaşan",
  completed: "Tamamlandı",
  cancelled: "İptal",
};

const fmtDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const getAppointmentStatus = (apt: ApiAppointment): "upcoming" | "completed" | "cancelled" => {
  if (apt.status === "completed" || apt.status === "cancelled") return apt.status;
  return new Date(apt.scheduledAt) < new Date() ? "completed" : "upcoming";
};

export default function AdvisorAppointments() {
  const t = useTranslations("advisorAppointmentsPage");
  const tFilters = useTranslations("appointmentPage");
  const [filter, setFilter] = useState<string>("all");
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [students, setStudents] = useState<{ userId: string; firstName: string; lastName: string }[]>([]);
  const [studentMap, setStudentMap] = useState<Map<string, { firstName: string; lastName: string }>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editAppointment, setEditAppointment] = useState<ApiAppointment | undefined>();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiAppointment | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [apts, assigns] = await Promise.all([getAppointments(), getMyAssignments()]);
      const map = new Map<string, { firstName: string; lastName: string }>();
      const options = assigns
        .map((a) => {
          const sid = a.studentId || a.student?.id || a.student?.userId;
          if (!sid) return null;
          map.set(sid, { firstName: a.student?.firstName ?? "", lastName: a.student?.lastName ?? "" });
          return { userId: sid, firstName: a.student?.firstName ?? "", lastName: a.student?.lastName ?? "" };
        })
        .filter((s): s is { userId: string; firstName: string; lastName: string } => s !== null);
      setStudents(options);
      setStudentMap(map);
      setAppointments(apts);
      setError(null);
    } catch (e) {
      console.error("Failed to load appointments:", e);
      setError("Randevular yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (data: {
    studentId?: string;
    title: string;
    scheduledAt: string;
    durationMinutes: number;
    description?: string;
    appointmentType: "online" | "face_to_face";
    meetingLink?: string;
  }) => {
    setSaving(true);
    try {
      if (editAppointment) {
        await updateAppointment(editAppointment.id, {
          title: data.title,
          scheduledAt: data.scheduledAt,
          durationMinutes: data.durationMinutes,
          description: data.description,
          appointmentType: data.appointmentType,
          meetingLink: data.meetingLink,
        });
        toast("success", "Appointment updated.");
      } else {
        const me = await getMe();
        const consultantId = me?.consultantProfile?.id ?? "";
        await createAppointment({
          studentId: data.studentId as string,
          ...(consultantId ? { consultantId } : {}),
          title: data.title,
          scheduledAt: data.scheduledAt,
          durationMinutes: data.durationMinutes,
          description: data.description,
          appointmentType: data.appointmentType,
          meetingLink: data.meetingLink,
        });
        toast("success", "Appointment created.");
      }
      setShowForm(false);
      setEditAppointment(undefined);
      await load();
    } catch (e) {
      const err = e as { status?: number; message?: string; issues?: unknown[] };
      toast(
        "error",
        `The appointment could not be saved. (${err.status ?? "?"}: ${err.message ?? "Unknown error"})${err.issues ? ` ${JSON.stringify(err.issues)}` : ""}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAppointment(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      toast("success", "Randevu silindi.");
    } catch (err) {
      console.error("Failed to delete appointment:", err);
      toast(
        "error",
        err instanceof ApiError && err.status === 403
          ? "Randevuyu silme yetkiniz yok. Yöneticiyle görüşün."
          : err instanceof ApiError
            ? `Randevu silinemedi (${err.status}: ${err.message}).`
            : "Randevu silinemedi."
      );
    } finally {
      setDeleting(false);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, { id: string; firstName: string; lastName: string; appointments: ApiAppointment[] }>();
    for (const apt of appointments) {
      if (filter !== "all" && getAppointmentStatus(apt) !== filter) continue;
      const key = apt.studentId;
      const student = apt.student ? { firstName: apt.student.firstName, lastName: apt.student.lastName } : studentMap.get(key);
      const entry = map.get(key) ?? {
        id: key,
        firstName: student?.firstName ?? "",
        lastName: student?.lastName ?? "",
        appointments: [],
      };
      entry.appointments.push(apt);
      map.set(key, entry);
    }
    return [...map.values()]
      .filter((s) => s.appointments.length > 0)
      .sort((a, b) => {
        const aUp = a.appointments.filter((x) => getAppointmentStatus(x) === "upcoming").length;
        const bUp = b.appointments.filter((x) => getAppointmentStatus(x) === "upcoming").length;
        return bUp - aUp;
      });
  }, [appointments, filter, studentMap]);

  const filterStats = {
    all: appointments.length,
    upcoming: appointments.filter((apt) => getAppointmentStatus(apt) === "upcoming").length,
    completed: appointments.filter((apt) => getAppointmentStatus(apt) === "completed").length,
    cancelled: appointments.filter((apt) => getAppointmentStatus(apt) === "cancelled").length,
  };

  const toggle = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: prev[id] === undefined ? false : !prev[id] }));
  };

  if (loading) {
    return (
      <div className="space-y-6">
      <PageTitle title={t("title")} />
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Toaster />
      <PageTitle
        namespace="advisorAppointmentsPage"
        helpKey="advisorAppointments"
        action={
          <button
            onClick={() => { setEditAppointment(undefined); setShowForm(true); }}
            className="flex items-center gap-1 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark"
          >
            <Plus className="w-4 h-4" /> Yeni Randevu
          </button>
        }
      />

      {error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 p-4">{error}</div>
      )}

      <FilterStats
        filters={[
          { key: "all", label: tFilters("filters.all"), color: "text-primary-dark" },
          { key: "upcoming", label: tFilters("filters.upcoming"), color: "text-emerald-600" },
          { key: "completed", label: tFilters("filters.past"), color: "text-gray-600" },
          { key: "cancelled", label: tFilters("filters.cancelled"), color: "text-red-600" },
        ]}
        stats={filterStats}
        activeFilter={filter}
        onFilterChange={setFilter}
      />

      <div className="space-y-5">
        {grouped.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <CalendarCheck className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">{t("noAppointments")}</p>
          </div>
        ) : (
          grouped.map((s) => {
            const isOpen = expanded[s.id] !== false;
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <button
                  onClick={() => toggle(s.id)}
                  className="w-full flex items-center gap-4 p-5 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="w-11 h-11 rounded-full bg-primary-light flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary-dark">{(s.firstName[0] ?? "") + (s.lastName[0] ?? "")}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{s.firstName} {s.lastName}</h3>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 shrink-0">
                    {s.appointments.length} randevu
                  </span>
                  <svg
                    className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100">
                    {s.appointments
                      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
                      .map((apt, i) => (
                        <div key={apt.id} className={`flex items-start gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-gray-50" : ""}`}>
                          <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
                            <div className={`w-2 h-2 rounded-full ${statusDot[getAppointmentStatus(apt)]}`} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium text-gray-900">{apt.title}</span>
                              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                                apt.appointmentType === "face_to_face"
                                  ? "bg-green-50 text-green-600 border-green-100"
                                  : "bg-blue-50 text-blue-600 border-blue-100"
                              }`}>
                                {apt.appointmentType === "face_to_face" ? "Yüz Yüze" : "Online"}
                              </span>
                              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${statusBadge[getAppointmentStatus(apt)]}`}>
                                {statusLabels[getAppointmentStatus(apt)]}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              {fmtDate(apt.scheduledAt)} · {fmtTime(apt.scheduledAt)} - {fmtTime(new Date(new Date(apt.scheduledAt).getTime() + (apt.durationMinutes ?? 30) * 60000).toISOString())}
                              {apt.meetingLink ? ` · ${apt.meetingLink}` : ""}
                            </p>
                            {apt.description && (
                              <p className="text-xs text-gray-400 mt-1 italic">&ldquo;{apt.description}&rdquo;</p>
                            )}
                          </div>

                          {getAppointmentStatus(apt) === "upcoming" && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => { setEditAppointment(apt); setShowForm(true); }}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                                title="Düzenle"
                              >
                                <Pencil className="w-3.5 h-3.5 text-gray-400" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(apt)}
                                className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                title="Randevuyu sil"
                                aria-label="Randevuyu sil"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {showForm && (
        <AdvisorAppointmentForm
          students={students}
          editData={editAppointment}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditAppointment(undefined); }}
          saving={saving}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Randevuyu Sil"
        message={deleteTarget ? `${deleteTarget.title} randevusunu silmek istediğinize emin misiniz?` : ""}
        confirmLabel="Randevuyu Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
