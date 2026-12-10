"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { getStorageStatus, type StorageStatus } from "@/lib/api/storage-status";

const REFRESH_MS = 60_000;

// Admin banner for the document storage state (AKK-820). Renders nothing while
// storage is healthy, while loading, and when the status cannot be read: a
// failed status call must not add noise to the admin pages.
export default function StorageStateBanner() {
  const t = useTranslations("adminStorageBanner");
  const [status, setStatus] = useState<StorageStatus | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      getStorageStatus()
        .then((s) => active && setStatus(s))
        .catch(() => active && setStatus(null));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (!status || status.state === "ok") return null;
  const revoked = status.state === "revoked";

  return (
    <div
      role="alert"
      data-testid="storage-state-banner"
      data-state={status.state}
      className="mb-4 flex items-start gap-3 rounded-panel border border-[#fecaca] bg-danger-bg p-4 text-danger-fg"
    >
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {t(revoked ? "revokedTitle" : "degradedTitle")}
        </p>
        <p className="text-[13px]">
          {t(revoked ? "revokedText" : "degradedText")}
        </p>
        {status.pendingDeletions > 0 && (
          <p className="text-[13px]">
            {t("pending")} {status.pendingDeletions}
          </p>
        )}
      </div>
    </div>
  );
}
