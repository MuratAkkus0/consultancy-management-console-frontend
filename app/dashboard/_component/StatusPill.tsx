import { AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";

export type PillTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONES: Record<PillTone, string> = {
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  danger: "bg-danger-bg text-danger-fg",
  info: "bg-info-bg text-info-fg",
  neutral: "bg-neutral-bg text-neutral-fg",
};

export default function StatusPill({ tone = "neutral", children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-flex h-[22px] items-center gap-1 rounded-full px-2 text-xs font-medium leading-4 whitespace-nowrap ${TONES[tone]}`}>
      {(tone === "warning" || tone === "danger") && <AlertTriangle className="size-3" aria-hidden="true" />}
      {children}
    </span>
  );
}
