"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import {
  CalendarCheck,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  User,
  UserCog,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  getAppointments,
  updateAppointment,
  deleteAppointment,
  type ApiAppointment,
} from "@/lib/api/appointments";
import { ApiError } from "@/lib/api/client";
import { getFormErrorSummary, type FormErrorTranslator } from "@/lib/formErrors";
import AdvisorAppointmentForm from "@/components/dashboard/AdvisorAppointmentForm";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/Toast";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import FilterStats from "@/app/dashboard/_component/FilterStats";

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

const STATUS_FILTERS = ["all", "upcoming", "completed", "cancelled"] as const;

const PAGE_SIZE = 10;

const fmtDate = (iso: string) => iso?.split("T")[0] ?? "";
const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// Labels of the edit form's fields, used when the API rejects one of them.
const APPOINTMENT_LABELS: Record<string, string> = {
  studentId: "Öğrenci",
  title: "Başlık",
  scheduledAt: "Tarih",
  durationMinutes: "Süre",
  appointmentType: "Randevu Tipi",
  meetingLink: "Toplantı Linki",
  description: "Notlar",
};

// "Could not update." plus what the API said, field errors listed readably.
function describeError(err: unknown, fallback: string, tf: FormErrorTranslator): string {
  if (!(err instanceof ApiError)) return fallback;
  const summary = getFormErrorSummary(err, { t: tf, fallback, labels: APPOINTMENT_LABELS });
  return summary === fallback ? fallback : `${fallback} ${summary}`;
}

export default function AdminAppointmentsPage() {
  const tf = useTranslations("formErrors");
  const tFilters = useTranslations("appointmentPage");
  const [allAppointments, setAllAppointments] = useState<ApiAppointment[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [editAppointment, setEditAppointment] = useState<ApiAppointment | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<ApiAppointment | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getAppointments()
      .then((appointments) => {
        if (!cancelled) setAllAppointments(appointments);
      })
      .catch((e) => {
        console.error("Failed to load appointments:", e);
        if (!cancelled) setAllAppointments([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleSave = async (data: {
    title: string;
    scheduledAt: string;
    durationMinutes: number;
    description?: string;
    appointmentType: "online" | "face_to_face";
    meetingLink?: string;
  }) => {
    if (!editAppointment || saving) return;
    setSaving(true);
    try {
      await updateAppointment(editAppointment.id, data);
      setEditAppointment(undefined);
      setLoading(true);
      setRefreshKey((key) => key + 1);
      toast("success", "Randevu güncellendi.");
    } catch (err) {
      console.error("Failed to update appointment:", err);
      toast("error", describeError(err, "Randevu güncellenemedi.", tf));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteAppointment(deleteTarget.id);
      setDeleteTarget(null);
      setLoading(true);
      setRefreshKey((key) => key + 1);
      toast("success", "Randevu silindi.");
    } catch (err) {
      console.error("Failed to delete appointment:", err);
      toast("error", describeError(err, "Randevu silinemedi.", tf));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = allAppointments.filter((apt) => {
    if (filterStatus !== "all" && apt.status !== filterStatus) return false;
    const q = search.toLowerCase();
    if (!q) return true;
    const consultant = apt.consultant
      ? `${apt.consultant.firstName} ${apt.consultant.lastName}`
      : "";
    const student = apt.student
      ? `${apt.student.firstName} ${apt.student.lastName}`
      : "";
    return (
      consultant.toLowerCase().includes(q) ||
      student.toLowerCase().includes(q) ||
      (apt.title ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const filterStats = {
    all: allAppointments.length,
    upcoming: allAppointments.filter((apt) => apt.status === "upcoming").length,
    completed: allAppointments.filter((apt) => apt.status === "completed").length,
    cancelled: allAppointments.filter((apt) => apt.status === "cancelled").length,
  };

  const handleFilter = (key: string) => {
    setFilterStatus(key);
    setSearch("");
    setPage(1);
  };

  const goToPage = (p: number) => setPage(p);

  return (
    <div className="space-y-6">
      <Toaster />
      <PageTitle title="Randevular" description="Tüm danışmanların randevuları" helpKey="appointments" />

      <FilterStats
        filters={STATUS_FILTERS.map((key) => ({
          key,
          label: tFilters(key === "completed" ? "filters.past" : `filters.${key}`),
          color: { all: "text-orange-600", upcoming: "text-emerald-600", completed: "text-gray-600", cancelled: "text-red-600" }[key],
        }))}
        stats={filterStats}
        activeFilter={filterStatus}
        onFilterChange={handleFilter}
      />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Danışman, öğrenci veya konu ara..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
        </div>
      ) : paged.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <CalendarCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Randevu bulunamadı</p>
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((apt) => (
            <div
              key={apt.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-gray-900">{apt.title}</h3>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                        apt.appointmentType === "face_to_face"
                          ? "bg-green-50 text-green-600 border-green-100"
                          : "bg-blue-50 text-blue-600 border-blue-100"
                      }`}
                    >
                      {apt.appointmentType === "face_to_face" ? "Yüz Yüze" : "Online"}
                    </span>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusBadge[apt.status]}`}
                    >
                      {statusLabels[apt.status]}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {fmtDate(apt.scheduledAt)} · {fmtTime(apt.scheduledAt)} -{" "}
                    {fmtTime(
                      new Date(
                        new Date(apt.scheduledAt).getTime() +
                          (apt.durationMinutes ?? 30) * 60000
                      ).toISOString()
                    )}
                    {apt.durationMinutes ? ` (${apt.durationMinutes} dk)` : ""}
                    {apt.meetingLink ? ` · ${apt.meetingLink}` : ""}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <UserCog className="w-3 h-3" />
                      {apt.consultant
                        ? `${apt.consultant.firstName} ${apt.consultant.lastName}`
                        : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {apt.student
                        ? `${apt.student.firstName} ${apt.student.lastName}`
                        : apt.studentId || "—"}
                    </span>
                    {apt.description && (
                      <span className="italic text-gray-400">
                        &ldquo;{apt.description}&rdquo;
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-4">
                  <button
                    type="button"
                    onClick={() => setEditAppointment(apt)}
                    className="p-1.5 hover:bg-gray-100 rounded-lg"
                    title="Randevuyu düzenle"
                    aria-label="Randevuyu düzenle"
                  >
                    <Pencil className="w-4 h-4 text-gray-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(apt)}
                    className="p-1.5 hover:bg-red-50 rounded-lg"
                    title="Randevuyu sil"
                    aria-label="Randevuyu sil"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Toplam {filtered.length} randevu
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Önceki
            </button>
            <span className="text-sm text-gray-500">
              Sayfa {safePage} / {totalPages}
            </span>
            <button
              onClick={() => goToPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sonraki <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {editAppointment && (
        <AdvisorAppointmentForm
          students={[]}
          editData={editAppointment}
          saving={saving}
          onSave={handleSave}
          onClose={() => setEditAppointment(undefined)}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Randevuyu Sil"
        message={deleteTarget ? `${deleteTarget.title} randevusunu silmek istediğinize emin misiniz?` : ""}
        confirmLabel="Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
