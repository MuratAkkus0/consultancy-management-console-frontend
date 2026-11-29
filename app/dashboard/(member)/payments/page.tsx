"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import { getMyPayments } from "@/lib/api/payments";
import { ApiError } from "@/lib/api/client";
import type { ApiPayment } from "@/types/crm";
import { CheckCircle, Clock, Loader2, CreditCard, ChevronLeft, ChevronRight } from "lucide-react";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import EmptyState from "@/app/dashboard/_component/EmptyState";
import PaymentModal from "@/components/payments/PaymentModal";

export default function PaymentsPage() {
  const t = useTranslations("paymentPage");
  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const [selectedPayment, setSelectedPayment] = useState<ApiPayment | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyPayments(page, limit)
      .then((res) => {
        if (cancelled) return;
        setPayments(res.data);
        setTotal(res.pagination.total);
      })
      .catch((e) => { if (!cancelled) setError(e instanceof ApiError ? e.message : "Ödemeler yüklenemedi."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page]);

  const totalPaid = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = payments.filter((p) => p.status === "pending").reduce((sum, p) => sum + p.amount, 0);
  const totalPages = Math.ceil(total / limit);

  const METHOD_LABELS: Record<string, string> = {
    cash: "Nakit",
    bank_transfer: "Havale",
    credit_card: "Kredi Kartı",
    other: "Diğer",
  };

  return (
    <div className="space-y-6">
      <PageTitle namespace="paymentPage" helpKey="memberPayments" />

      {error && (
        <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[160px] bg-gradient-to-br from-green-50 to-white rounded-xl p-4 border border-green-100">
              <p className="text-sm text-green-600 font-medium">{t("card.totalPaid")}</p>
              <p className="text-2xl font-bold text-green-700 mt-1">{totalPaid.toLocaleString()} €</p>
            </div>
            {pendingAmount > 0 && (
              <div className="flex-1 min-w-[160px] bg-gradient-to-br from-yellow-50 to-white rounded-xl p-4 border border-yellow-100">
                <p className="text-sm text-yellow-600 font-medium">{t("card.pendingAmount")}</p>
                <p className="text-2xl font-bold text-yellow-700 mt-1">{pendingAmount.toLocaleString()} €</p>
              </div>
            )}
          </div>

          {payments.length === 0 ? (
            <EmptyState message={t("empty")} />
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => {
                const isPaid = payment.status === "paid";
                return (
                  <div
                    key={payment.id}
                    className="bg-white rounded-xl p-4 border border-gray-100 hover:shadow-md transition-all flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isPaid ? "bg-green-100" : "bg-yellow-100"
                      }`}>
                        <CreditCard className={`w-5 h-5 ${isPaid ? "text-green-600" : "text-yellow-600"}`} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 text-sm">
                          {payment.note || "Ödeme"}
                        </h4>
                        <p className="text-xs text-gray-400">
                          {t("card.date")}: {payment.paidAt
                            ? new Date(payment.paidAt).toLocaleDateString("tr-TR")
                            : payment.createdAt
                              ? new Date(payment.createdAt).toLocaleDateString("tr-TR")
                              : "–"}
                        </p>
                        {payment.method && (
                          <p className="text-xs text-gray-400">{METHOD_LABELS[payment.method] || payment.method}</p>
                        )}
                        {!isPaid && (
                          <p className="text-xs font-mono font-bold text-blue-600 mt-1">
                            MSG-{payment.id.slice(0, 8).toUpperCase()}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{payment.amount.toLocaleString()} {payment.currency}</p>
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                          isPaid ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                        }`}>
                          {isPaid ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {isPaid ? t("statuses.paid") : t("statuses.pending")}
                        </span>
                      </div>
                      {!isPaid && (
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                        >
                          Öde
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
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

      <PaymentModal
        open={!!selectedPayment}
        onClose={() => setSelectedPayment(null)}
        paymentId={selectedPayment?.id ?? ""}
        description={selectedPayment?.note ?? ""}
        amount={selectedPayment?.amount ?? 0}
        currency={selectedPayment?.currency ?? "EUR"}
      />
    </div>
  );
}
