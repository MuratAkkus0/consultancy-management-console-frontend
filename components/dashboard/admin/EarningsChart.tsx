"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/i18n/client";
import { getAdminEarnings } from "@/lib/adminStore";
import type { MonthlyEarnings } from "@/types/admin";
import { localeTag } from "@/lib/dashboardFormat";
import Panel from "@/app/dashboard/_component/Panel";
import ErrorBanner from "@/app/dashboard/_component/ErrorBanner";
import Skeleton from "@/app/dashboard/_component/Skeleton";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

const PAID = "var(--color-chart-paid)";
const PENDING = "var(--color-chart-pending)";

function monthLabel(key: string | undefined, locale: string): string {
  if (!key) return "";
  const [y, m] = key.split("-");
  if (!y || !m) return key;
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(localeTag(locale), { month: "short" });
}

export default function EarningsChart() {
  const t = useTranslations("adminOverviewPage");
  const { locale } = useLocale();
  const [data, setData] = useState<MonthlyEarnings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchEarnings = useCallback(() => {
    getAdminEarnings()
      .then(setData)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetchEarnings();
  }, [fetchEarnings]);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  const money = useCallback(
    (v: number) =>
      new Intl.NumberFormat(localeTag(locale), { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v),
    [locale],
  );
  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const totalPending = data.reduce((sum, d) => sum + d.pending, 0);

  return (
    <Panel title={t("monthlyEarnings")} href="/dashboard/admin/payments" hrefLabel={t("viewAll")} busy={loading}>
      <div className="px-4 pb-4 md:px-5">
        {loading && <Skeleton className="h-72 w-full" />}
        {!loading && error && <ErrorBanner onRetry={load} />}
        {!loading && !error && (
          <>
            <ul className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-sm" style={{ background: PAID }} aria-hidden="true" />
                <span className="text-muted">{t("paid")}</span>
                <span className="font-semibold tabular-nums text-ink">{money(totalRevenue)}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-sm" style={{ background: PENDING }} aria-hidden="true" />
                <span className="text-muted">{t("pending")}</span>
                <span className="font-semibold tabular-nums text-ink">{money(totalPending)}</span>
              </li>
            </ul>
            <div role="img" aria-label={t("chartLabel")} className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#eef0f2" />
                  <XAxis
                    dataKey="month"
                    tickFormatter={(k) => monthLabel(k, locale)}
                    tick={{ fontSize: 12, fill: "var(--color-muted)" }}
                    axisLine={{ stroke: "var(--color-line)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(Number(v ?? 0) / 1000)}k €`}
                    tick={{ fontSize: 12, fill: "var(--color-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    labelFormatter={(k) => monthLabel(String(k), locale)}
                    formatter={(value, name) => [money(Number(value ?? 0)), name === "revenue" ? t("paid") : t("pending")]}
                    contentStyle={{ borderRadius: "8px", border: "1px solid var(--color-line)" }}
                  />
                  <Bar dataKey="revenue" stackId="e" fill={PAID} stroke="#fff" strokeWidth={2} maxBarSize={32} />
                  <Bar dataKey="pending" stackId="e" fill={PENDING} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-3 font-medium text-primary-dark">{t("showTable")}</summary>
              <div className="overflow-x-auto">
                <table className="w-full text-start">
                  <caption className="sr-only">{t("monthlyEarnings")}</caption>
                  <thead>
                    <tr className="text-xs text-muted">
                      <th scope="col" className="py-2 text-start font-medium">{t("monthlyEarnings")}</th>
                      <th scope="col" className="py-2 text-end font-medium">{t("paid")}</th>
                      <th scope="col" className="py-2 text-end font-medium">{t("pending")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((d) => (
                      <tr key={d.month} className="border-t border-line">
                        <th scope="row" className="py-2 text-start font-normal">{d.month}</th>
                        <td className="py-2 text-end tabular-nums">{money(d.revenue)}</td>
                        <td className="py-2 text-end tabular-nums">{money(d.pending)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </div>
    </Panel>
  );
}
