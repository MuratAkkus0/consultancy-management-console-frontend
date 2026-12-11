"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ApiError } from "@/lib/api/client";
import {
  getRetentionSettings,
  getRetentionStatus,
  getRetentionUpcoming,
  updateRetentionSettings,
  type RetentionRun,
  type RetentionSettings,
  type RetentionUpcomingEntry,
} from "@/lib/api/retention";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import PageTitle from "@/app/dashboard/_component/PageTitle";

type Field =
  | "documentsAfterCaseClosedDays"
  | "accountDataAfterCaseClosedDays"
  | "inactivityMonths";

// Limits as the API enforces them (design-b B2, Aegis addendum).
const FIELDS: { key: Field; min: number; max: number }[] = [
  { key: "documentsAfterCaseClosedDays", min: 30, max: 730 },
  { key: "accountDataAfterCaseClosedDays", min: 30, max: 3650 },
  { key: "inactivityMonths", min: 6, max: 120 },
];

const toDraft = (s: RetentionSettings): Record<Field, string> => ({
  documentsAfterCaseClosedDays: s.documentsAfterCaseClosedDays?.toString() ?? "",
  accountDataAfterCaseClosedDays:
    s.accountDataAfterCaseClosedDays?.toString() ?? "",
  inactivityMonths: s.inactivityMonths?.toString() ?? "",
});

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString() : "-";

// Admin retention screen (AKK-813): periods, the 14-day list and the latest
// purge reports. Switching a period off asks for an explicit confirmation.
export default function AdminRetentionPage() {
  const t = useTranslations("adminRetention");
  const [settings, setSettings] = useState<RetentionSettings | null>(null);
  const [draft, setDraft] = useState<Record<Field, string> | null>(null);
  const [upcoming, setUpcoming] = useState<RetentionUpcomingEntry[]>([]);
  const [runs, setRuns] = useState<RetentionRun[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getRetentionSettings(),
      getRetentionUpcoming(),
      getRetentionStatus(),
    ])
      .then(([s, u, st]) => {
        if (!active) return;
        setSettings(s);
        setDraft(toDraft(s));
        setUpcoming(u.data);
        setRuns(st.runs);
      })
      .catch(() => active && setLoadFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (loadFailed) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {t("loadFailed")}
      </p>
    );
  }
  if (!settings || !draft) {
    return <Loader2 className="size-5 animate-spin" aria-label={t("loading")} />;
  }

  const parsed = (key: Field): number | null | "invalid" => {
    const raw = draft[key].trim();
    if (raw === "") return null;
    const field = FIELDS.find((f) => f.key === key)!;
    const n = Number(raw);
    return Number.isInteger(n) && n >= field.min && n <= field.max
      ? n
      : "invalid";
  };
  const values = Object.fromEntries(FIELDS.map((f) => [f.key, parsed(f.key)]));
  const invalid = FIELDS.some((f) => values[f.key] === "invalid");
  const switchesOff = FIELDS.some(
    (f) => values[f.key] === null && settings[f.key] !== null
  );
  const unchanged = FIELDS.every((f) => values[f.key] === settings[f.key]);

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const patch: Record<string, number | null | boolean> = {};
      for (const f of FIELDS) {
        patch[f.key] = values[f.key] as number | null;
      }
      if (switchesOff) patch.confirmDisable = true;
      const next = await updateRetentionSettings(patch);
      setSettings(next);
      setDraft(toDraft(next));
      setMessage(t("saved"));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("saveFailed"));
    } finally {
      setSaving(false);
      setConfirmOff(false);
    }
  };

  const latest = runs[0]?.payload;

  return (
    <div className="space-y-6">
      <PageTitle title={t("title")} />
      <p className="text-sm text-gray-600">{t("intro")}</p>

      <form
        className="space-y-4 rounded-panel border border-gray-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (switchesOff) setConfirmOff(true);
          else void save();
        }}
      >
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1">
            <label
              htmlFor={f.key}
              className="block text-sm font-medium text-gray-900"
            >
              {t(`fields.${f.key}`)}
            </label>
            <input
              id={f.key}
              type="number"
              inputMode="numeric"
              min={f.min}
              max={f.max}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className="w-40 rounded-button border border-gray-300 px-3 py-2 text-sm"
              aria-invalid={values[f.key] === "invalid"}
            />
            <p className="text-[13px] text-gray-500">
              {t(`hints.${f.key}`)} ({f.min}-{f.max}; {t("emptyOff")})
            </p>
          </div>
        ))}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-green-700">
            {message}
          </p>
        )}
        <button
          type="submit"
          disabled={saving || invalid || unchanged}
          className="rounded-button bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {t("save")}
        </button>
      </form>

      <ConfirmDialog
        open={confirmOff}
        title={t("offTitle")}
        message={t("offText")}
        confirmLabel={t("offConfirm")}
        cancelLabel={t("cancel")}
        variant="danger"
        loading={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirmOff(false)}
      />

      <section className="space-y-2 rounded-panel border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">
          {t("upcomingTitle")}
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-gray-600">{t("upcomingNone")}</p>
        ) : (
          <table className="w-full text-left text-sm" data-testid="upcoming">
            <thead>
              <tr className="text-gray-500">
                <th className="py-1 font-medium">{t("student")}</th>
                <th className="py-1 font-medium">{t("documentsOn")}</th>
                <th className="py-1 font-medium">{t("accountOn")}</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((u) => (
                <tr key={u.studentId} className="border-t border-gray-100">
                  <td className="py-1">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="py-1">{day(u.documentsPurgeAt)}</td>
                  <td className="py-1">{day(u.accountDataPurgeAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2 rounded-panel border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">{t("runsTitle")}</h2>
        {settings.firstRunAt && (
          <p className="text-[13px] text-gray-600">
            {t("firstRun")} {day(settings.firstRunAt)}
          </p>
        )}
        {latest ? (
          <p data-testid="latest-run" className="text-sm text-gray-800">
            {latest.dryRun ? t("dryRun") : t("realRun")}:{" "}
            {t("accounts")} {latest.accounts.purged}/{latest.accounts.due},{" "}
            {t("documents")} {latest.documents.purged}/{latest.documents.due},{" "}
            {t("inactivity")} {latest.inactivity.notified}/
            {latest.inactivity.autoClosed}
          </p>
        ) : (
          <p className="text-sm text-gray-600">{t("runsNone")}</p>
        )}
      </section>
    </div>
  );
}
