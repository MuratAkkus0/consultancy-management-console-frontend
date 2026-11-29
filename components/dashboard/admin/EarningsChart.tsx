"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/i18n/client";
import { getAdminEarnings } from "@/lib/adminStore";
import type { MonthlyEarnings } from "@/types/admin";
import { ApiError } from "@/lib/api/client";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";

const MONTH_LABELS: Record<string, string> = {
  "01": "Oca", "02": "Şub", "03": "Mar", "04": "Nis",
  "05": "May", "06": "Haz", "07": "Tem", "08": "Ağu",
  "09": "Eyl", "10": "Eki", "11": "Kas", "12": "Ara",
};

function formatMonth(key: string | undefined): string {
  if (!key) return "";
  const parts = key.split("-");
  return parts.length === 2 ? MONTH_LABELS[parts[1]] ?? key : key;
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 0 }).format(value);
}

export default function EarningsChart() {
  const t = useTranslations("adminOverviewPage");
  const [data, setData] = useState<MonthlyEarnings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getAdminEarnings()
      .then((earnings) => { if (!cancelled) setData(earnings); })
      .catch((reason) => { if (!cancelled) setError(reason instanceof ApiError ? reason.message : "Ödemeler yüklenemedi."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const totalPending = data.reduce((sum, d) => sum + d.pending, 0);

  if (loading) return <div className="rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500">...</div>;
  if (error) return <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">{error}</div>;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900">{t("monthlyEarnings")}</h2>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-gray-600">{t("paid")}</span>
            <span className="font-semibold text-gray-900">{formatAmount(totalRevenue)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-orange-400" />
            <span className="text-gray-600">{t("pending")}</span>
            <span className="font-semibold text-gray-900">{formatAmount(totalPending)}</span>
          </div>
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              tick={{ fontSize: 12, fill: "#9CA3AF" }}
              axisLine={{ stroke: "#E5E7EB" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => `€${(Number(v ?? 0) / 1000).toFixed(0)}k`}
              tick={{ fontSize: 12, fill: "#9CA3AF" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value, name) => [
                formatAmount(Number(value ?? 0)),
                name === "revenue" ? t("paid") : t("pending"),
              ]}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #E5E7EB",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              }}
            />
            <Legend
              formatter={(value: string) =>
                value === "revenue" ? t("paid") : t("pending")
              }
              iconType="circle"
            />
            <Bar
              dataKey="revenue"
              fill="#10B981"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
            />
            <Bar
              dataKey="pending"
              fill="#FB923C"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
