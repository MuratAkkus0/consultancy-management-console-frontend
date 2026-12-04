"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { getAllStudents, loadAdvisors } from "@/lib/adminStore";
import { Search, UserX, Trash2, Save, Check } from "lucide-react";
import Link from "next/link";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { getFormErrorSummary } from "@/lib/formErrors";

export default function AdminStudents() {
  const t = useTranslations("adminStudentsPage");
  const tf = useTranslations("formErrors");
  const PAGE_SIZE = 10;
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [students, setStudents] = useState<Awaited<ReturnType<typeof getAllStudents>>>([]);
  const [loading, setLoading] = useState(true);
  const [advisors, setAdvisors] = useState<Awaited<ReturnType<typeof loadAdvisors>>>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([getAllStudents(), loadAdvisors()]).then(([s, a]) => {
      setStudents(s);
      setAdvisors(a);
      setLoading(false);
      setPage(1);
    });
  }, []);

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [confirm, setConfirm] = useState<{
    type: "assign" | "unassign" | "delete";
    studentId: string;
    studentName: string;
    advisorId?: string;
  } | null>(null);

  const filtered = students.filter((s) => {
    const name = `${s.preInterview.firstName} ${s.preInterview.lastName}`.toLowerCase();
    return name.includes(search.toLowerCase()) || s.preInterview.email.toLowerCase().includes(search.toLowerCase());
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleDraftChange = (studentId: string, advisorId: string) => {
    setDrafts((prev) => ({ ...prev, [studentId]: advisorId }));
  };

  const isDirty = (studentId: string) => {
    const s = students.find((s) => s.id === studentId);
    if (!s) return false;
    const current = s.assignedAdvisorId || "";
    const draft = drafts[studentId];
    if (draft === undefined) return false;
    return draft !== current;
  };

  const handleSaveClick = (studentId: string) => {
    const s = students.find((s) => s.id === studentId);
    const name = s ? `${s.preInterview.firstName} ${s.preInterview.lastName}` : "";
    const advisorId = drafts[studentId];
    if (advisorId) {
      setConfirm({ type: "assign", studentId, studentName: name, advisorId });
    } else {
      setConfirm({ type: "unassign", studentId, studentName: name });
    }
  };

  const handleConfirm = async () => {
    if (!confirm) return;

    const { assignStudentToAdvisor, unassignStudent, deleteStudent } = await import("@/lib/adminStore");

    try {
      if (confirm.type === "assign") {
        await assignStudentToAdvisor(confirm.studentId, confirm.advisorId!);
      } else if (confirm.type === "unassign") {
        await unassignStudent(confirm.studentId);
      } else if (confirm.type === "delete") {
        await deleteStudent(confirm.studentId);
      }
      const [s, a] = await Promise.all([getAllStudents(), loadAdvisors()]);
      setStudents(s);
      setAdvisors(a);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[confirm.studentId];
        return next;
      });
      setSuccessMsg(confirm.type === "delete" ? t("deleted") : t("updated"));
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      console.error("Assignment save failed:", e);
      setErrorMsg(
        getFormErrorSummary(e, {
          t: tf,
          fallback: "İşlem başarısız oldu",
          labels: { consultantId: "Danışman", studentId: "Öğrenci" },
        })
      );
      setTimeout(() => setErrorMsg(""), 5000);
    }
    setConfirm(null);
  };

  const handleDeleteClick = (studentId: string) => {
    const s = students.find((s) => s.id === studentId);
    const name = s ? `${s.preInterview.firstName} ${s.preInterview.lastName}` : "";
    setConfirm({ type: "delete", studentId, studentName: name });
  };

  return (
    <div className="space-y-6">
      <PageTitle namespace="adminStudentsPage" helpKey="students" />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={t("searchPlaceholder")}
          className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 text-sm rounded-xl border border-green-200">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <p className="text-gray-500">{t("empty")}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <p className="text-gray-500">Sonuç bulunamadı</p>
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paged.map((s, i) => (
              <div key={s.id} className="flex flex-col justify-between p-4 border border-gray-100 rounded-lg hover:shadow-md transition-shadow bg-white">
                <div>
                  <div className="flex items-center justify-between">
                    <Link href={`/dashboard/danisman-ogrenciler/${s.id}`} className="font-medium text-gray-900 hover:text-orange-600">
                      {s.preInterview.firstName} {s.preInterview.lastName}
                    </Link>
                    <div className="flex items-center gap-1">
                      <div className="text-xs text-gray-400">#{(safePage - 1) * PAGE_SIZE + i + 1}</div>
                      <button onClick={() => handleDeleteClick(s.id)} className="p-1.5 hover:bg-red-50 rounded-lg" title={t("delete")}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-2">{s.preInterview.email}</div>
                  <div className="text-xs text-gray-500 mt-1">{s.preInterview.targetCountry}</div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <select
                    value={drafts[s.id] ?? s.assignedAdvisorId ?? ""}
                    onChange={(e) => handleDraftChange(s.id, e.target.value)}
                    className={`flex-1 px-2 py-1 rounded-lg text-xs font-medium border ${
                      s.assignedAdvisorId
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "bg-gray-50 text-gray-500 border-gray-200"
                    }`}
                  >
                    <option value="">{t("unassigned")}</option>
                    {advisors.map((a) => (
                      <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                    ))}
                  </select>

                  {isDirty(s.id) && (
                    <button
                      onClick={() => handleSaveClick(s.id)}
                      className="flex items-center gap-1 px-2 py-1 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600"
                    >
                      <Save className="w-3 h-3" /> {t("save")}
                    </button>
                  )}

                  <div className="flex gap-1">
                    {s.assignedAdvisorId && !isDirty(s.id) ? (
                      <button onClick={() => { setDrafts((prev) => ({ ...prev, [s.id]: "" })); handleSaveClick(s.id); }} className="p-1.5 hover:bg-red-50 rounded-lg" title={t("removeAssignment")}>
                        <UserX className="w-4 h-4 text-red-400" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Önceki
            </button>
            <div className="text-sm text-gray-500">
              Sayfa {safePage} / {totalPages}
            </div>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sonraki →
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={
          confirm?.type === "assign" ? t("confirmAssignTitle") :
          confirm?.type === "unassign" ? t("confirmUnassignTitle") :
          t("confirmDeleteTitle")
        }
        message={
          confirm?.type === "assign" ? t("confirmAssignMessage") :
          confirm?.type === "unassign" ? t("confirmUnassignMessage") :
          t("confirmDeleteMessage")
        }
        variant={confirm?.type === "delete" ? "danger" : "warning"}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
