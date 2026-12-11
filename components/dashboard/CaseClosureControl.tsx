"use client";

import { useEffect, useState } from "react";
import { Archive, Loader2, RotateCcw } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ApiError } from "@/lib/api/client";
import { getStudentById } from "@/lib/api/students";
import {
  closeCase,
  reopenCase,
  type CaseState,
} from "@/lib/api/retention";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const fromProfile = (
  studentId: string,
  profile: Record<string, unknown> | null | undefined
): CaseState => ({
  studentId,
  caseClosedAt: (profile?.caseClosedAt as string | null | undefined) ?? null,
  caseClosedBy: (profile?.caseClosedBy as string | null | undefined) ?? null,
  retentionHoldUntil:
    (profile?.retentionHoldUntil as string | null | undefined) ?? null,
  documentsPurgedAt:
    (profile?.documentsPurgedAt as string | null | undefined) ?? null,
});

// Close / reopen a student's case (AKK-813). Closing starts the retention
// clock: documents and account data are deleted automatically after the
// periods set by the admin. Reopening cancels that until the documents were
// purged. The server decides who may do this (admin or the assigned
// consultant); a refusal is shown, never hidden.
export default function CaseClosureControl({
  studentId,
}: {
  studentId: string;
}) {
  const t = useTranslations("caseClosure");
  const [state, setState] = useState<CaseState | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getStudentById(studentId)
      .then((s) => active && setState(fromProfile(studentId, s.studentProfile)))
      .catch(() => active && setState(null));
    return () => {
      active = false;
    };
  }, [studentId]);

  if (!state) return null;

  const closed = state.caseClosedAt !== null;
  const purged = state.documentsPurgedAt !== null;

  const run = async (action: (id: string) => Promise<CaseState>) => {
    setBusy(true);
    setError("");
    try {
      setState(await action(studentId));
      setConfirm(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("failed"));
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="case-closure"
      className="flex flex-wrap items-center gap-3 rounded-panel border border-gray-200 bg-white p-4"
    >
      <Archive className="size-5 shrink-0 text-gray-500" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900">
          {closed ? t("closedTitle") : t("openTitle")}
        </p>
        <p className="text-[13px] text-gray-600">
          {closed
            ? purged
              ? t("closedPurged")
              : `${t("closedText")} ${new Date(state.caseClosedAt!).toLocaleDateString()}`
            : t("openText")}
        </p>
        {state.retentionHoldUntil && (
          <p className="text-[13px] text-gray-600">
            {t("hold")} {new Date(state.retentionHoldUntil).toLocaleDateString()}
          </p>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-red-600">
            {error}
          </p>
        )}
      </div>
      {closed ? (
        <button
          type="button"
          disabled={busy || purged}
          onClick={() => void run(reopenCase)}
          className="inline-flex items-center gap-2 rounded-button border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <RotateCcw className="size-4" aria-hidden="true" />
          )}
          {t("reopen")}
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirm(true)}
          className="inline-flex items-center gap-2 rounded-button bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          <Archive className="size-4" aria-hidden="true" />
          {t("close")}
        </button>
      )}
      <ConfirmDialog
        open={confirm}
        title={t("confirmTitle")}
        message={t("confirmText")}
        confirmLabel={t("close")}
        cancelLabel={t("cancel")}
        variant="warning"
        loading={busy}
        onConfirm={() => void run(closeCase)}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
