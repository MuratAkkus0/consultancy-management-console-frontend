"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { loadAdvisors, addAdvisor, deleteAdvisor, updateAdvisor, toggleAdvisorActive, setCachedAdvisorContentPermission } from "@/lib/adminStore";
import { getConsultantById } from "@/lib/api/consultants";
import type { AdvisorInfo } from "@/types/advisor";
import { Users, Mail, Phone, Plus, X, Check, PowerOff, Power, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import ContentPermissionSwitch from "@/components/site-content/admin/ContentPermissionSwitch";
import { useSession } from "@/lib/auth-client";

type AdvisorRow = AdvisorInfo & { studentCount: number };

export default function AdminAdvisors() {
  const t = useTranslations("adminAdvisorsPage");
  const tCreate = useTranslations("adminAdvisorsPage.createAdvisor");
  const [advisors, setAdvisors] = useState<AdvisorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ advisorId: string; advisorName: string } | null>(null);
  const [editing, setEditing] = useState<AdvisorRow | null>(null);
  const { data: session } = useSession();
  const viewerRole = (session?.user as { role?: string } | undefined)?.role;

  useEffect(() => {
    loadAdvisors().then((data) => {
      setAdvisors(data);
      setLoading(false);
    });
  }, []);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    maxActiveStudents: "",
  });
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError("");
  };

  const resetForm = () => {
    setForm({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "", phone: "" });
    setShowPassword(false);
    setFormError("");
  };

  const handleSubmit = async () => {
    if (form.password.length < 12) {
      setFormError("Password must be at least 12 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    setFormError("");

    try {
      await addAdvisor({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        phone: form.phone,
      });

      const data = await loadAdvisors();
      setAdvisors(data);
      setShowModal(false);
      resetForm();
      setSuccessMsg(tCreate("success"));
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Bir hata oluştu";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (advisorId: string, isActive: boolean) => {
    setTogglingId(advisorId);
    try {
      await toggleAdvisorActive(advisorId, isActive);
      const data = await loadAdvisors();
      setAdvisors(data);
      setSuccessMsg(isActive ? t("deactivated") : t("activated"));
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "İşlem başarısız oldu");
      setTimeout(() => setErrorMsg(""), 5000);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteClick = (a: AdvisorRow) => {
    setConfirm({ advisorId: a.id, advisorName: `${a.firstName} ${a.lastName}` });
  };

  const handleDeleteConfirm = async () => {
    if (!confirm) return;
    try {
      await deleteAdvisor(confirm.advisorId);
      const data = await loadAdvisors();
      setAdvisors(data);
      setConfirm(null);
      setSuccessMsg("Danışman silindi");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch {
      setConfirm(null);
      setErrorMsg("Silme başarısız oldu");
      setTimeout(() => setErrorMsg(""), 5000);
    }
  };

  const handleEditClick = async (a: AdvisorRow) => {
    setEditing(a);
    setEditError("");
    setEditForm({
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      phone: a.phone ?? "",
      maxActiveStudents: "",
    });
    try {
      const detail = await getConsultantById(a.id);
      setEditForm({
        firstName: detail.firstName ?? a.firstName,
        lastName: detail.lastName ?? a.lastName,
        email: detail.email ?? a.email,
        phone: detail.phone ?? a.phone ?? "",
        maxActiveStudents: detail.maxActiveStudents != null ? String(detail.maxActiveStudents) : "",
      });
    } catch {
      setEditError("Danışman detayı alınamadı, mevcut bilgilerle devam ediliyor.");
    }
  };

  const handleEditChange = (key: string, value: string) => {
    setEditForm((prev) => ({ ...prev, [key]: value }));
    setEditError("");
  };

  const handleEditSubmit = async () => {
    if (!editing) return;
    setEditSaving(true);
    setEditError("");
    try {
      await updateAdvisor(editing.id, {
        user: {
          firstName: editForm.firstName,
          lastName: editForm.lastName,
          email: editForm.email,
          phone: editForm.phone || undefined,
        },
        consultantProfile: {
          maxActiveStudents: editForm.maxActiveStudents ? Number(editForm.maxActiveStudents) : undefined,
        },
      });
      const data = await loadAdvisors();
      setAdvisors(data);
      setEditing(null);
      setSuccessMsg("Danışman güncellendi");
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      setEditError(e instanceof Error ? e.message : "Güncelleme başarısız oldu");
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle
        namespace="adminAdvisorsPage"
        helpKey="advisors"
        action={
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> {tCreate("title")}
          </button>
        }
      />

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
      ) : advisors.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <p className="text-gray-500">{t("empty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {advisors.map((a) => {
            const isActive = a.isActive !== false;
            return (
              <div key={a.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:border-orange-200 transition-all">
                <Link
                  href={`/dashboard/admin/danismanlar/${a.id}`}
                  className="block"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                      <span className="text-lg font-bold text-orange-600">{a.avatar}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">{a.firstName} {a.lastName}</h3>
                        <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}>
                          {isActive ? "Aktif" : "Pasif"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 text-xs text-gray-500 mb-3">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {a.email}</span>
                    {a.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {a.phone}</span>}
                  </div>
                </Link>
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 mt-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-orange-600">
                    <Users className="w-4 h-4" />
                    <span>{a.studentCount} {t("studentCount")}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleToggleActive(a.id, isActive)}
                      disabled={togglingId === a.id}
                      className={`p-1.5 rounded-lg transition-colors ${isActive ? "hover:bg-red-50" : "hover:bg-green-50"}`}
                      title={isActive ? t("deactivate") : "Aktif et"}
                    >
                      {togglingId === a.id ? (
                        <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                      ) : isActive ? (
                        <PowerOff className="w-4 h-4 text-red-400" />
                      ) : (
                        <Power className="w-4 h-4 text-green-500" />
                      )}
                    </button>
                    <button
                      onClick={() => handleEditClick(a)}
                      className="p-1.5 hover:bg-orange-50 rounded-lg transition-colors"
                      title="Düzenle"
                    >
                      <Pencil className="w-4 h-4 text-orange-400" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(a)}
                      className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>
                <ContentPermissionSwitch
                  // GET /consultants returns users, so `id` is the user id;
                  // `userId` wins if a profile-shaped row ever carries one.
                  consultantUserId={a.userId || a.id}
                  viewerRole={viewerRole}
                  viewerUserId={session?.user.id}
                  checked={a.canManageContent === true}
                  onChange={(next) => {
                    setCachedAdvisorContentPermission(a.id, next);
                    setAdvisors((rows) => rows.map((row) => (row.id === a.id ? { ...row, canManageContent: next } : row)));
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowModal(false)}>
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">{tCreate("title")}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-500">{tCreate("description")}</p>

              {formError && (
                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("firstName")}</label>
                  <input type="text" value={form.firstName} onChange={(e) => handleChange("firstName", e.target.value)}
                    placeholder={tCreate("firstNamePlaceholder")}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("lastName")}</label>
                  <input type="text" value={form.lastName} onChange={(e) => handleChange("lastName", e.target.value)}
                    placeholder={tCreate("lastNamePlaceholder")}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("email")}</label>
                  <input type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)}
                    placeholder={tCreate("emailPlaceholder")}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("password")}</label>
                  <input type="password" value={form.password} onChange={(e) => handleChange("password", e.target.value)}
                    placeholder={tCreate("passwordPlaceholder")}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("password")}</label>
                  <div className="relative">
                    <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => handleChange("password", e.target.value)}
                      placeholder={tCreate("passwordPlaceholder")}
                      className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">At least 12 characters.</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Confirm password</label>
                  <input type={showPassword ? "text" : "password"} value={form.confirmPassword} onChange={(e) => handleChange("confirmPassword", e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{tCreate("phone")}</label>
                <input type="text" value={form.phone} onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder={tCreate("phonePlaceholder")}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-100">
              <button onClick={() => { setShowModal(false); resetForm(); }} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tCreate("cancel")}
              </button>
              <button onClick={handleSubmit} disabled={isSubmitting || !form.firstName || !form.lastName || !form.email || !form.password || form.password !== form.confirmPassword}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed">
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {tCreate("submitting")}
                  </>
                ) : tCreate("submit")}
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setEditing(null)}>
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Danışmanı Düzenle</h2>
              <button onClick={() => setEditing(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-500">
                {editing.firstName} {editing.lastName} danışmanının bilgilerini güncelleyin.
              </p>

              {editError && (
                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ad</label>
                  <input type="text" value={editForm.firstName} onChange={(e) => handleEditChange("firstName", e.target.value)}
                    placeholder="Ad"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Soyad</label>
                  <input type="text" value={editForm.lastName} onChange={(e) => handleEditChange("lastName", e.target.value)}
                    placeholder="Soyad"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">E-posta</label>
                  <input type="email" value={editForm.email} onChange={(e) => handleEditChange("email", e.target.value)}
                    placeholder="E-posta"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Telefon</label>
                  <input type="text" value={editForm.phone} onChange={(e) => handleEditChange("phone", e.target.value)}
                    placeholder="Telefon"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Maks. Aktif Öğrenci</label>
                <input type="number" min={1} max={100} value={editForm.maxActiveStudents} onChange={(e) => handleEditChange("maxActiveStudents", e.target.value)}
                  placeholder="5"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-100">
              <button onClick={() => setEditing(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                İptal
              </button>
              <button onClick={handleEditSubmit} disabled={editSaving || !editForm.firstName || !editForm.lastName || !editForm.email}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed">
                {editSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Kaydediliyor...
                  </>
                ) : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title="Danışmanı Sil"
        message={confirm ? `${confirm.advisorName} danışmanını silmek istediğinize emin misiniz?` : ""}
        confirmLabel="Sil"
        cancelLabel="İptal"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
