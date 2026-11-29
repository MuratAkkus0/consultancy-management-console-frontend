"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import {
  FileText, Plus, Loader2, Search, Pencil, Trash2
} from "lucide-react";
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  type ApiApplication,
} from "@/lib/api/applications";
import { getMyAssignments, getAssignments } from "@/lib/api/assignments";
import { getMe } from "@/lib/api/me";
import { ApiError } from "@/lib/api/client";
import AdvisorApplicationForm from "@/components/dashboard/AdvisorApplicationForm";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import FilterStats from "@/app/dashboard/_component/FilterStats";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/Toast";

const STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  pending: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
};

const STATUS_KEY_MAP: Record<string, string> = {
  accepted: "approved",
  applied: "pending",
  rejected: "rejected",
};

interface AppRow {
  app: ApiApplication;
  studentName: string;
}

interface StudentOption {
  userId: string;
  firstName: string;
  lastName: string;
}

export default function AdvisorApplicationsPage() {
  const t = useTranslations("applications");
  const [allApps, setAllApps] = useState<AppRow[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [consultantId, setConsultantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editApp, setEditApp] = useState<ApiApplication | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadApplications();
  }, []);

  async function loadApplications() {
    setLoading(true);
    setLoadError(false);
    try {
      const [apps, assignments, me] = await Promise.all([
        getApplications(),
        getMyAssignments(),
        getMe(),
      ]);
      setConsultantId(
        me.consultantProfile?.id ?? assignments[0]?.consultant?.id ?? ""
      );
      const studentMap = new Map<string, { firstName: string; lastName: string }>();
      const options: StudentOption[] = [];
      for (const a of assignments) {
        const sid = a.studentId || a.student?.id || a.student?.userId;
        if (!sid) continue;
        studentMap.set(sid, {
          firstName: a.student?.firstName ?? "",
          lastName: a.student?.lastName ?? "",
        });
        options.push({
          userId: sid,
          firstName: a.student?.firstName ?? "",
          lastName: a.student?.lastName ?? "",
        });
      }
      setStudents(options);
      setAllApps(
        apps.map((app) => {
          const st = app.student ?? studentMap.get(app.studentId);
          return {
            app,
            studentName: st ? `${st.firstName} ${st.lastName}` : "—",
          };
        })
      );
    } catch (e) {
      console.error("Failed to load applications:", e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  const filtered = allApps.filter(({ app, studentName }) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      studentName.toLowerCase().includes(q) ||
      (app.universityName ?? "").toLowerCase().includes(q) ||
      (app.targetProgram ?? "").toLowerCase().includes(q) ||
      (app.title ?? "").toLowerCase().includes(q)
    );
  });

  filtered.sort((a, b) => {
    const da = a.app.createdAt ? new Date(a.app.createdAt).getTime() : 0;
    const db = b.app.createdAt ? new Date(b.app.createdAt).getTime() : 0;
    return db - da;
  });

  const handleSave = async (
    studentId: string,
    data: {
      title: string;
      universityName: string;
      targetProgram: string;
      targetCity: string;
      status: "applied" | "accepted" | "rejected";
    }
  ) => {
    if (saving) return;
    setSaving(true);
    try {
      if (editApp) {
        await updateApplication(editApp.id, data);
        toast("success", "Application updated.");
      } else {
        const cid =
          consultantId ||
          (await getAssignments({ studentId }).then(
            (a) => a[0]?.consultant?.id
          )) ||
          undefined;
        const body = { studentId, consultantId: cid, ...data };
        await createApplication(body);
        toast("success", "Application created.");
      }
      setShowForm(false);
      setEditApp(undefined);
      await loadApplications();
    } catch (err) {
      console.error("[application] save failed:", err);
      const detail =
        err instanceof ApiError && err.issues?.length
          ? ` (${JSON.stringify(err.issues)})`
          : "";
      toast(
        "error",
        err instanceof ApiError
          ? `The application could not be saved (${err.status}: ${err.message})${detail}.`
          : "The application could not be saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteApplication(deleteTarget.id);
      setDeleteTarget(null);
      await loadApplications();
      toast("success", "Application deleted.");
    } catch (err) {
      console.error("[application] delete failed:", err);
      toast(
        "error",
        err instanceof ApiError && err.status === 403
          ? "Başvuruyu silme yetkiniz yok. Yöneticiyle görüşün."
          : err instanceof ApiError
            ? `Başvuru silinemedi (${err.status}: ${err.message}).`
            : "Başvuru silinemedi."
      );
    } finally {
      setDeleting(false);
    }
  };

  const stats = {
    all: allApps.length,
    pending: allApps.filter((r) => STATUS_KEY_MAP[r.app.status] === "pending").length,
    approved: allApps.filter((r) => STATUS_KEY_MAP[r.app.status] === "approved").length,
    rejected: allApps.filter((r) => STATUS_KEY_MAP[r.app.status] === "rejected").length,
  };

  const [filterStatus, setFilterStatus] = useState("all");

  const statusFiltered = filtered.filter(({ app }) => {
    if (filterStatus === "all") return true;
    return STATUS_KEY_MAP[app.status] === filterStatus;
  });

  return (
    <div className="space-y-6">
      <Toaster />
      <PageTitle
        namespace="applications"
        descriptionKey="subtitle"
        helpKey="advisorApplications"
        action={
          <button
            onClick={() => { setEditApp(undefined); setShowForm(true); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 shadow-sm"
          >
            <Plus className="w-4 h-4" /> {t("new")}
          </button>
        }
      />

      <FilterStats
        filters={(["all", "pending", "approved", "rejected"] as const).map((key) => ({
          key,
          label: t(`filters.${key}`),
          color: { all: "text-orange-600", pending: "text-blue-600", approved: "text-green-600", rejected: "text-red-600" }[key],
        }))}
        stats={stats}
        activeFilter={filterStatus}
        onFilterChange={setFilterStatus}
      />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("search")}
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          Başvurular yüklenemedi. Bağlantıyı kontrol edip sayfayı yenileyin.
        </div>
      ) : statusFiltered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">{t("empty")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {statusFiltered.map(({ app, studentName }) => (
            <div key={app.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900">{app.universityName || app.title}</h3>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[STATUS_KEY_MAP[app.status]]}`}>
                      {t(`statuses.${STATUS_KEY_MAP[app.status]}`)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">{app.targetProgram} — {[app.targetCity, app.targetState].filter(Boolean).join(", ")}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {studentName}
                    </span>
                    {app.createdAt && <span>{t("date")}: {app.createdAt.split("T")[0]}</span>}
                    {app.updatedAt && <span>{t("lastUpdate")}: {app.updatedAt.split("T")[0]}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-4">
                  <button
                    onClick={() => setDeleteTarget({ id: app.id, label: `${app.universityName || app.title} — ${app.targetProgram ?? ""}` })}
                    className="p-1.5 hover:bg-red-50 rounded-lg"
                    title="Sil"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                  <button
                    onClick={() => { setEditApp(app); setShowForm(true); }}
                    className="p-1.5 hover:bg-gray-100 rounded-lg"
                    title={t("edit")}
                  >
                    <Pencil className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Başvuruyu Sil"
        message={deleteTarget ? `${deleteTarget.label} başvurusunu silmek istediğinize emin misiniz?` : ""}
        confirmLabel="Sil"
        cancelLabel="İptal"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {showForm && (
        <AdvisorApplicationForm
          students={students}
          editData={editApp}
          saving={saving}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditApp(undefined); }}
        />
      )}
    </div>
  );
}
