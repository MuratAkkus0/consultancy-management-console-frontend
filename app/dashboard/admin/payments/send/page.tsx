"use client";

import { useState, useEffect } from "react";
import { createPayment } from "@/lib/api/payments";
import { getStudents } from "@/lib/api/students";
import { useTranslations } from "@/i18n/client";
import { FieldError, fieldAria, fieldBorder } from "@/components/FieldError";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  requiredFieldErrors,
  type FieldErrors,
} from "@/lib/formErrors";
import type { StudentProfile } from "@/lib/api/students";
import { CreditCard, Check, Loader2 } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";

// Fields with a message under their input; anything else (e.g. currency, which
// the form fixes to EUR) is listed in the summary.
const FIELDS = ["studentId", "amount", "method", "status", "paidAt", "note"] as const;

const LABELS: Record<string, string> = {
  studentId: "Öğrenci",
  amount: "Tutar",
  method: "Ödeme Yöntemi",
  status: "Durum",
  paidAt: "Ödeme Tarihi",
  note: "Not",
  currency: "Para Birimi",
};

const inputClass = (invalid: boolean) =>
  `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${fieldBorder(invalid)}`;

export default function SendPayment() {
  const tf = useTranslations("formErrors");
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"pending" | "paid">("pending");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // The user is fixing this field; drop its stale message.
  const clearFieldError = (field: string) =>
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  useEffect(() => {
    getStudents(1, 200)
      .then((res) => setStudents(res.data))
      .catch(() => {});
  }, []);

  const resetForm = () => {
    setSelectedStudentId("");
    setAmount("");
    setMethod("bank_transfer");
    setNote("");
    setStatus("pending");
    setPaidAt(new Date().toISOString().slice(0, 10));
    setFieldErrors({});
    setError("");
  };

  const handleSubmit = async () => {
    const missing = requiredFieldErrors(
      { studentId: selectedStudentId, amount, paidAt },
      // A payment date is only sent (and needed) for a paid payment.
      status === "paid" ? ["studentId", "amount", "paidAt"] : ["studentId", "amount"],
      tf
    );
    if (!missing.amount && !(Number(amount) > 0)) {
      missing.amount = tf("rules.greater_than").replace("{min}", "0");
    }
    setFieldErrors(missing);
    if (hasFieldErrors(missing)) {
      setError(tf("summary"));
      return;
    }
    try {
      setLoading(true);
      setError("");
      await createPayment({
        studentId: selectedStudentId,
        amount: Number(amount),
        currency: "EUR",
        method: method || undefined,
        note: note.trim() || undefined,
        status,
        paidAt: status === "paid" ? new Date(paidAt).toISOString() : undefined,
      });
      setSuccessMsg("Ödeme başarıyla kaydedildi!");
      resetForm();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      setFieldErrors(getFieldErrors(e, tf));
      setError(
        getFormErrorSummary(e, { t: tf, fallback: "Ödeme oluşturulamadı.", shownFields: FIELDS, labels: LABELS })
      );
    } finally {
      setLoading(false);
    }
  };

  const METHODS = [
    { value: "bank_transfer", label: "Havale" },
    { value: "cash", label: "Nakit" },
    { value: "credit_card", label: "Kredi Kartı" },
    { value: "other", label: "Diğer" },
  ];

  return (
    <div className="space-y-6">
      <PageTitle
        title="Ödeme Oluştur"
        description="Bir öğrenci için yeni ödeme kaydı oluşturun"
        helpKey="paymentsSend"
      />

      {successMsg && (
        <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 text-sm rounded-xl border border-green-200">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {error && (
        <div role="alert" className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="space-y-5">
          <div>
            <label htmlFor="studentId" className="block text-xs font-medium text-gray-700 mb-1">Öğrenci *</label>
            <select
              id="studentId"
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                clearFieldError("studentId");
              }}
              className={`${inputClass(!!fieldErrors.studentId)} bg-white`}
              {...fieldAria("studentId-error", fieldErrors.studentId)}
            >
              <option value="">Öğrenci seçin...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || s.id.slice(0, 8)} — {s.email ?? ""}
                </option>
              ))}
            </select>
            <FieldError id="studentId-error" message={fieldErrors.studentId} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="amount" className="block text-xs font-medium text-gray-700 mb-1">Tutar (€) *</label>
              <div className="relative">
                <input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    clearFieldError("amount");
                  }}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  className={`${inputClass(!!fieldErrors.amount)} pr-8`}
                  {...fieldAria("amount-error", fieldErrors.amount)}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
              </div>
              <FieldError id="amount-error" message={fieldErrors.amount} />
            </div>

            <div>
              <label htmlFor="method" className="block text-xs font-medium text-gray-700 mb-1">Ödeme Yöntemi</label>
              <select
                id="method"
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value);
                  clearFieldError("method");
                }}
                className={`${inputClass(!!fieldErrors.method)} bg-white`}
                {...fieldAria("method-error", fieldErrors.method)}
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              <FieldError id="method-error" message={fieldErrors.method} />
            </div>
          </div>

          <div>
            <label htmlFor="status" className="block text-xs font-medium text-gray-700 mb-1">Durum</label>
            <select
              id="status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "pending" | "paid");
                clearFieldError("status");
                clearFieldError("paidAt");
              }}
              className={`${inputClass(!!fieldErrors.status)} bg-white`}
              {...fieldAria("status-error", fieldErrors.status)}
            >
              <option value="pending">Ödenmedi</option>
              <option value="paid">Ödendi</option>
            </select>
            <FieldError id="status-error" message={fieldErrors.status} />
          </div>

          {status === "paid" && (
            <div>
              <label htmlFor="paidAt" className="block text-xs font-medium text-gray-700 mb-1">Ödeme Tarihi *</label>
              <input
                id="paidAt"
                type="date"
                value={paidAt}
                onChange={(e) => {
                  setPaidAt(e.target.value);
                  clearFieldError("paidAt");
                }}
                className={inputClass(!!fieldErrors.paidAt)}
                {...fieldAria("paidAt-error", fieldErrors.paidAt)}
              />
              <FieldError id="paidAt-error" message={fieldErrors.paidAt} />
            </div>
          )}

          <div>
            <label htmlFor="note" className="block text-xs font-medium text-gray-700 mb-1">Not</label>
            <textarea
              id="note"
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                clearFieldError("note");
              }}
              placeholder="Ödeme notu (opsiyonel)"
              className={`${inputClass(!!fieldErrors.note)} resize-none`}
              {...fieldAria("note-error", fieldErrors.note)}
            />
            <FieldError id="note-error" message={fieldErrors.note} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-5 border-t border-gray-100">
          <button
            onClick={resetForm}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl"
          >
            Temizle
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
            {loading ? "Kaydediliyor..." : "Ödeme Oluştur"}
          </button>
        </div>
      </div>
    </div>
  );
}
