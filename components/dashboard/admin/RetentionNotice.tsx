"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { getRetentionUpcoming } from "@/lib/api/retention";

// Admin notice (AKK-813): students whose data is deleted automatically within
// the next 14 days. Renders nothing when there are none, while loading and
// when the list cannot be read.
export default function RetentionNotice() {
  const t = useTranslations("adminRetention");
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    getRetentionUpcoming()
      .then((r) => active && setCount(r.data.length))
      .catch(() => active && setCount(0));
    return () => {
      active = false;
    };
  }, []);

  if (count === 0) return null;

  return (
    <div
      role="status"
      data-testid="retention-notice"
      className="mb-4 flex items-start gap-3 rounded-panel border border-[#fde68a] bg-[#fffbeb] p-4 text-[#92400e]"
    >
      <Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {t("noticeTitle")} {count}
        </p>
        <p className="text-[13px]">
          {t("noticeText")}{" "}
          <Link
            href="/dashboard/admin/retention"
            className="font-medium underline"
          >
            {t("noticeLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
