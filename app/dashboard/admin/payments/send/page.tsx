"use client";

import { useState, useEffect } from "react";
import { createPayment } from "@/lib/api/payments";
import { getStudents } from "@/lib/api/students";
import { ApiError } from "@/lib/api/client";
import type { StudentProfile } from "@/lib/api/students";
import { CreditCard, Check, Loader2 } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";

export default function SendPayment() {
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
  };

  const handleSubmit = async () => {
    if (!selectedStudentId || !amount || Number(amount) <= 0) return;
    try {
      setLoading(true);
      setError("");
      await createPayment({
        studentId: selectedStudentId,
        amount: Number(amount),
        currency: "EUR",
        method: method || undefined,
        note: note || undefined,
        status,
        paidAt: status === "paid" ? new Date(paidAt).toISOString() : undefined,
      });
      setSuccessMsg("Ödeme başarıyla kaydedildi!");
      resetForm();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Ödeme oluşturulamadı.");
    } finally {
      setLoading(false);
    }
  };

  const isValid = selectedStudentId && amount && Number(amount) > 0;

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
        <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Öğrenci</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              <option value="">Öğrenci seçin...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || s.id.slice(0, 8)} — {s.email ?? ""}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tutar (€)</label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 pr-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ödeme Yöntemi</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Durum</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "pending" | "paid")}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            >
              <option value="pending">Ödenmedi</option>
              <option value="paid">Ödendi</option>
            </select>
          </div>

          {status === "paid" && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ödeme Tarihi</label>
              <input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Not</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ödeme notu (opsiyonel)"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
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
            disabled={!isValid || loading}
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
