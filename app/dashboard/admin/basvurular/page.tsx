"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import {
  FileText,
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
  getApplicationsPage,
  updateApplication,
  deleteApplication,
  type ApiApplication,
} from "@/lib/api/applications";
import { ApiError } from "@/lib/api/client";
import { getFormErrorSummary, type FormErrorTranslator } from "@/lib/formErrors";
import AdvisorApplicationForm from "@/components/dashboard/AdvisorApplicationForm";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/Toast";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import FilterStats from "@/app/dashboard/_component/FilterStats";

const STATUS_KEY_MAP: Record<string, string> = {
  accepted: "approved",
  applied: "pending",
  rejected: "rejected",
};

const STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  pending: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
};

const STATUS_FILTERS = ["all", "pending", "approved", "rejected"] as const;
const API_STATUS_FILTER: Record<string, string> = {
  pending: "applied",
  approved: "accepted",
  rejected: "rejected",
};

// Labels of the edit form's fields, used when the API rejects one of them.
const APPLICATION_LABELS: Record<string, string> = {
  studentId: "Öğrenci",
  title: "Başlık",
  universityName: "Kurum",
  targetProgram: "Program",
  targetCity: "Lokasyon",
  status: "Durum",
};

// "Could not update." plus what the API said, field errors listed readably.
function describeError(err: unknown, fallback: string, tf: FormErrorTranslator): string {
  if (!(err instanceof ApiError)) return fallback;
  const summary = getFormErrorSummary(err, { t: tf, fallback, labels: APPLICATION_LABELS });
  return summary === fallback ? fallback : `${fallback} ${summary}`;
}

export default function AdminApplicationsPage() {
  const tf = useTranslations("formErrors");
  const t = useTranslations("applications");
  const LIMIT = 20;
  const [apps, setApps] = useState<ApiApplication[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterCounts, setFilterCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [editApp, setEditApp] = useState<ApiApplication | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<ApiApplication | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getApplicationsPage(page, LIMIT, filterStatus !== "all" ? { status: API_STATUS_FILTER[filterStatus] } : undefined)
      .then((res) => {
        if (cancelled) return;
        setApps(res.data ?? []);
        setTotal(res.pagination?.total ?? 0);
      })
      .catch((e) => {
        console.error("Failed to load applications:", e);
        if (!cancelled) {
          setApps([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, filterStatus, refreshKey]);

  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled(STATUS_FILTERS.map((key) =>
      getApplicationsPage(1, 1, key === "all" ? undefined : { status: API_STATUS_FILTER[key] })
    )).then((results) => {
      if (cancelled) return;
      const counts: Record<string, number> = {};
      results.forEach((result, index) => {
        if (result.status === "fulfilled") counts[STATUS_FILTERS[index]] = result.value.pagination?.total ?? 0;
      });
      setFilterCounts(counts);
    });
    return () => { cancelled = true; };
  }, [refreshKey]);

  const handleSave = async (_studentId: string, data: {
    title: string;
    universityName: string;
    targetProgram: string;
    targetCity: string;
    status: "applied" | "accepted" | "rejected";
  }) => {
    if (!editApp || saving) return;
    setSaving(true);
    try {
      await updateApplication(editApp.id, data);
      setEditApp(undefined);
      setLoading(true);
      setRefreshKey((key) => key + 1);
      toast("success", "Başvuru güncellendi.");
    } catch (err) {
      console.error("Failed to update application:", err);
      toast("error", describeError(err, "Başvuru güncellenemedi.", tf));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteApplication(deleteTarget.id);
      setDeleteTarget(null);
      setLoading(true);
      setRefreshKey((key) => key + 1);
      toast("success", "Başvuru silindi.");
    } catch (err) {
      console.error("Failed to delete application:", err);
      toast("error", describeError(err, "Başvuru silinemedi.", tf));
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const safePage = Math.min(page, totalPages);

  const filtered = apps.filter((app) => {
    const q = search.toLowerCase();
    if (!q) return true;
    const consultant = app.consultant
      ? `${app.consultant.firstName} ${app.consultant.lastName}`
      : "";
    const student = app.student
      ? `${app.student.firstName} ${app.student.lastName}`
      : "";
    return (
      consultant.toLowerCase().includes(q) ||
      student.toLowerCase().includes(q) ||
      (app.universityName ?? "").toLowerCase().includes(q) ||
      (app.targetProgram ?? "").toLowerCase().includes(q) ||
      (app.title ?? "").toLowerCase().includes(q)
    );
  });

  const handleFilter = (key: string) => {
    setLoading(true);
    setFilterStatus(key);
    setSearch("");
    setPage(1);
  };

  const goToPage = (p: number) => {
    setLoading(true);
    setPage(p);
  };

  return (
    <div className="space-y-6">
      <Toaster />
      <PageTitle
        namespace="applications"
        descriptionFallback="Tüm danışmanların başvuruları"
        helpKey="applications"
      />

      <FilterStats
        filters={STATUS_FILTERS.map((key) => ({
          key,
          label: t(`filters.${key}`),
          color: { all: "text-orange-600", pending: "text-blue-600", approved: "text-green-600", rejected: "text-red-600" }[key],
        }))}
        stats={filterCounts}
        activeFilter={filterStatus}
        onFilterChange={handleFilter}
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
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">{t("empty")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900">
                      {app.universityName || app.title}
                    </h3>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[STATUS_KEY_MAP[app.status]]}`}
                    >
                      {t(`statuses.${STATUS_KEY_MAP[app.status]}`)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {app.targetProgram}{" "}
                    {[app.targetCity, app.targetState].filter(Boolean).join(", ")}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <UserCog className="w-3 h-3" />
                      {app.consultant
                        ? `${app.consultant.firstName} ${app.consultant.lastName}`
                        : "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {app.student
                        ? `${app.student.firstName} ${app.student.lastName}`
                        : app.studentId || "—"}
                    </span>
                    {app.createdAt && (
                      <span>
                        {t("date")}: {app.createdAt.split("T")[0]}
                      </span>
                    )}
                    {app.updatedAt && (
                      <span>
                        {t("lastUpdate")}: {app.updatedAt.split("T")[0]}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-4">
                  <button
                    type="button"
                    onClick={() => setEditApp(app)}
                    className="p-1.5 hover:bg-gray-100 rounded-lg"
                    title="Başvuruyu düzenle"
                    aria-label="Başvuruyu düzenle"
                  >
                    <Pencil className="w-4 h-4 text-gray-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(app)}
                    className="p-1.5 hover:bg-red-50 rounded-lg"
                    title="Başvuruyu sil"
                    aria-label="Başvuruyu sil"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Toplam {total} başvuru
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
      {editApp && (
        <AdvisorApplicationForm
          students={[]}
          editData={editApp}
          saving={saving}
          onSave={handleSave}
          onClose={() => setEditApp(undefined)}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Başvuruyu Sil"
        message={deleteTarget ? `${deleteTarget.universityName || deleteTarget.title} başvurusunu silmek istediğinize emin misiniz?` : ""}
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
