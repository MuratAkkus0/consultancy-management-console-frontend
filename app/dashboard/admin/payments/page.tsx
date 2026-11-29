"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "@/i18n/client";
import { getPayments, updatePayment, deletePayment } from "@/lib/api/payments";
import { getStudents } from "@/lib/api/students";
import { ApiError } from "@/lib/api/client";
import type { ApiPayment } from "@/types/crm";
import type { StudentProfile } from "@/lib/api/students";
import { Trash2, Check, Loader2, ChevronLeft, ChevronRight, Filter, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import PageTitle from "@/app/dashboard/_component/PageTitle";

const DATE_FILTER_LIMIT = 100;

export default function AdminAllPayments() {
  const t = useTranslations("adminPaymentsPage");

  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [studentMap, setStudentMap] = useState<Record<string, { name: string; email: string }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [fetchedAll, setFetchedAll] = useState(false);
  const limit = 20;

  const [confirmDelete, setConfirmDelete] = useState<ApiPayment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markingPaid, setMarkingPaid] = useState<string | null>(null);

  const [filterStudentId, setFilterStudentId] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "paid">("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const hasActiveFilters = filterStudentId || filterStatus !== "all" || filterDateFrom || filterDateTo;
  const isDateFilterActive = !!(filterDateFrom || filterDateTo);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        setError("");
        if (isDateFilterActive) {
          const res = await getPayments(1, DATE_FILTER_LIMIT, filterStudentId || undefined, undefined, undefined, filterStatus !== "all" ? filterStatus : undefined);
          if (!cancelled) { setPayments(res.data); setTotal(res.pagination.total); setFetchedAll(res.pagination.total <= DATE_FILTER_LIMIT); }
        } else {
          const res = await getPayments(page, limit, filterStudentId || undefined, undefined, undefined, filterStatus !== "all" ? filterStatus : undefined);
          if (!cancelled) { setPayments(res.data); setTotal(res.pagination.total); setFetchedAll(false); }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.message : "Ödemeler yüklenemedi.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [page, filterStudentId, filterStatus, isDateFilterActive]);

  useEffect(() => {
    getStudents(1, 200)
      .then((res) => {
        const map: Record<string, { name: string; email: string }> = {};
        for (const s of res.data) {
          const displayName = s.name || `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || s.id.slice(0, 8);
          map[s.id] = { name: displayName, email: s.email ?? "" };
        }
        setAllStudents(res.data);
        setStudentMap(map);
      })
      .catch(() => {});
  }, []);

  const filteredPayments = useMemo(() => {
    if (!isDateFilterActive) return payments;
    return payments.filter((p) => {
      const dateStr = p.paidAt || p.createdAt;
      if (!dateStr) return false;
      const d = new Date(dateStr);
      if (filterDateFrom && d < new Date(filterDateFrom)) return false;
      if (filterDateTo) {
        const to = new Date(filterDateTo);
        to.setHours(23, 59, 59, 999);
        if (d > to) return false;
      }
      return true;
    });
  }, [payments, isDateFilterActive, filterDateFrom, filterDateTo]);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleToggleStatus = async (payment: ApiPayment, newStatus: "pending" | "paid") => {
    try {
      setMarkingPaid(payment.id);
      await updatePayment(payment.id, { status: newStatus });
      setPayments((prev) => prev.map((p) => (p.id === payment.id ? { ...p, status: newStatus } : p)));
      showSuccess(t("successMessages.statusUpdated"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Güncelleme başarısız.");
    } finally {
      setMarkingPaid(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      setDeleting(true);
      await deletePayment(confirmDelete.id);
      setPayments((prev) => prev.filter((p) => p.id !== confirmDelete.id));
      setTotal((prev) => prev - 1);
      showSuccess(t("successMessages.entryDeleted"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Silme başarısız.");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const resetFilters = () => {
    setFilterStudentId("");
    setFilterStatus("all");
    setFilterDateFrom("");
    setFilterDateTo("");
    setPage(1);
  };

  const totalPages = isDateFilterActive
    ? 1
    : Math.ceil(total / limit);

  const getStudentInfo = (studentId: string) =>
    studentMap[studentId] || { name: "Bilinmeyen", email: "" };

  const METHOD_LABELS: Record<string, string> = {
    cash: "Nakit",
    bank_transfer: "Havale",
    credit_card: "Kredi Kartı",
    other: "Diğer",
  };

  return (
    <div className="space-y-6">
      <PageTitle namespace="adminPaymentsPage" helpKey="payments" />

      {successMsg && (
        <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 text-sm rounded-xl border border-green-200">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtreler</span>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="ml-auto flex items-center gap-1 text-xs text-orange-600 hover:text-orange-700 font-medium"
            >
              <X className="w-3 h-3" />
              Temizle
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Öğrenci</label>
            <select
              value={filterStudentId}
              onChange={(e) => { setFilterStudentId(e.target.value); setPage(1); }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              <option value="">Tümü</option>
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || s.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Durum</label>
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value as "all" | "pending" | "paid"); setPage(1); }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              <option value="all">Tümü</option>
              <option value="paid">Ödendi</option>
              <option value="pending">Ödenmedi</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Başlangıç Tarihi</label>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Bitiş Tarihi</label>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {isDateFilterActive && !fetchedAll && total > DATE_FILTER_LIMIT && (
          <p className="text-xs text-yellow-600 mt-2">
            Tarih filtresi en fazla {DATE_FILTER_LIMIT} kayıt üzerinde çalışır ({total} toplam)
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      ) : filteredPayments.length === 0 ? (
        <div className="p-8 text-center text-gray-400">{t("empty")}</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPayments.map((p) => {
              const student = getStudentInfo(p.studentId);
              const isPaid = p.status === "paid";
              return (
                <div key={p.id} className="relative p-4 border border-gray-100 rounded-lg bg-white hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">{student.name}</div>
                      <div className="text-xs text-gray-400">{student.email}</div>
                    </div>
                    <button
                      onClick={() => setConfirmDelete(p)}
                      className="p-1.5 hover:bg-red-50 rounded-lg shrink-0"
                      title={t("delete")}
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>

                  <div className="mt-3">
                    <div className="text-sm font-bold text-gray-900">{p.amount.toLocaleString()} {p.currency}</div>
                    {p.method && (
                      <div className="text-xs text-gray-400 mt-0.5">{METHOD_LABELS[p.method] || p.method}</div>
                    )}
                    <div className="text-xs text-gray-400 mt-0.5">
                      {p.paidAt
                        ? new Date(p.paidAt).toLocaleDateString("tr-TR")
                        : p.createdAt
                          ? new Date(p.createdAt).toLocaleDateString("tr-TR")
                          : "–"}
                    </div>
                  </div>

                  {p.note && (
                    <div className="mt-2 text-sm text-gray-600 line-clamp-2">{p.note}</div>
                  )}

                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="text-xs text-gray-400">Açıklama kodu:</span>
                    <code className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      MSG-{p.id.slice(0, 8).toUpperCase()}
                    </code>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <select
                      value={p.status}
                      onChange={(e) => handleToggleStatus(p, e.target.value as "pending" | "paid")}
                      disabled={markingPaid === p.id}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-orange-500 disabled:opacity-50 ${
                        isPaid
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      <option value="pending">Ödenmedi</option>
                      <option value="paid">Ödendi</option>
                    </select>
                    {markingPaid === p.id && (
                      <Loader2 className="w-3 h-3 animate-spin text-orange-500" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {!isDateFilterActive && totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-gray-500">{page} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={t("confirmTitle")}
        message={
          confirmDelete
            ? `${getStudentInfo(confirmDelete.studentId).name} — ${confirmDelete.amount} ${confirmDelete.currency} ${t("confirmMessage")}`
            : ""
        }
        confirmLabel={deleting ? "Siliniyor..." : "Sil"}
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => !deleting && setConfirmDelete(null)}
      />
    </div>
  );
}
