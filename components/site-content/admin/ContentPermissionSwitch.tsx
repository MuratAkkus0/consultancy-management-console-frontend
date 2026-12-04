"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { setConsultantContentPermission } from "@/lib/api/siteContent";

/**
 * "Can edit content" switch on the consultants screen (AKK-322). Only an
 * admin sees it, and never on their own account; the backend enforces both
 * (admin-only endpoint, 403 on one's own id).
 */
export default function ContentPermissionSwitch({
  consultantUserId,
  viewerRole,
  viewerUserId,
  checked,
  onChange,
}: {
  consultantUserId: string;
  viewerRole: string | undefined;
  viewerUserId: string | undefined;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const t = useTranslations("adminAdvisorsPage");
  const tf = useTranslations("formErrors");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (viewerRole !== "admin" || !consultantUserId || consultantUserId === viewerUserId) return null;

  const toggle = async () => {
    const next = !checked;
    setBusy(true);
    setError("");
    try {
      const res = await setConsultantContentPermission(consultantUserId, next);
      onChange(res?.canManageContent ?? next);
    } catch (e) {
      setError(getFormErrorSummary(e, { t: tf, fallback: t("contentPermissionError") }));
    } finally {
      setBusy(false);
    }
  };

  const id = `content-permission-${consultantUserId}`;
  return (
    <div className="mt-2 border-t border-gray-100 pt-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-xs font-medium text-gray-600">
          {t("contentPermission")}
        </label>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={busy}
          onClick={toggle}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-orange-500" : "bg-gray-300"}`}
        >
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : "translate-x-0.5"}`} />
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
