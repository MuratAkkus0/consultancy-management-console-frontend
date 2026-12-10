"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { revealPassportNumber } from "@/lib/api/students";
import { maskedPassport } from "@/lib/passport";

// Masked passport number (AKK-809). Everybody sees "•••• ••••1234". The
// owner student and the assigned consultant also get a Reveal button, which
// asks the server for the full number (audit-logged there) and hides it again
// after a short time. The number is held in component state only.
const AUTO_HIDE_MS = 30_000;

export default function PassportNumber({
  studentId,
  last4,
  isSet,
  canReveal,
  className,
}: {
  studentId: string;
  last4?: string | null;
  isSet?: boolean;
  canReveal: boolean;
  className?: string;
}) {
  const t = useTranslations("general");
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setValue(null);
  };

  const reveal = async () => {
    setBusy(true);
    setError(false);
    try {
      const res = await revealPassportNumber(studentId);
      setValue(res.passportNumber ?? "");
      timer.current = setTimeout(() => setValue(null), AUTO_HIDE_MS);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const shown = value ?? maskedPassport(last4, isSet);
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <span data-testid="passport-number" className="font-mono">
        {shown}
      </span>
      {canReveal && isSet && (
        <button
          type="button"
          onClick={value === null ? reveal : hide}
          disabled={busy}
          className="inline-flex items-center gap-1 text-xs text-primary-orange hover:underline disabled:opacity-50"
        >
          {value === null ? <Eye size={14} /> : <EyeOff size={14} />}
          {busy ? t("passport.loading") : value === null ? t("passport.reveal") : t("passport.hide")}
        </button>
      )}
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {t("passport.revealError")}
        </span>
      )}
    </span>
  );
}
