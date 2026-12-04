"use client";

import { useRef, type CSSProperties } from "react";
import { Check, X } from "lucide-react";
import { LogoMark } from "./LandingHeader";
import { DEMO } from "./demo-data";
import { usePrefersReducedMotion, useScrollProgress } from "./scroll-hooks";

/** Start offsets (viewport units) and tilt (deg) of each scattered chip. */
const SCATTER: { x: number; y: number; r: number }[] = [
  { x: -30, y: -22, r: -12 },
  { x: 28, y: -24, r: 9 },
  { x: -34, y: 6, r: 7 },
  { x: 33, y: 8, r: -8 },
  { x: -18, y: 26, r: 10 },
  { x: 20, y: 27, r: -6 },
];

const CHIP_TONES = [
  "text-emerald-700",
  "text-green-800",
  "text-sky-700",
  "text-rose-700",
  "text-indigo-700",
  "text-amber-800",
];

/** Custom properties consumed by the `.l-chaos-*` rules in landing.css. */
function vars(values: Record<string, string | number>): CSSProperties {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [`--${key}`, value]),
  ) as CSSProperties;
}

/**
 * Scroll-linked storytelling: chats, spreadsheets and loose files are pulled
 * into one checklist card as the visitor scrolls through a pinned stage, and
 * the bridge line appears when the last chip has landed. The scroll position
 * is the only JS input (`--p`); every transform is computed in CSS. With
 * reduced motion the before/after is shown side by side.
 */
export default function ChaosToOrder({ bridge }: { bridge: string }) {
  const reduce = usePrefersReducedMotion();

  if (reduce) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <ul className="flex flex-wrap gap-3" aria-hidden>
            {DEMO.chaosChips.map((chip, index) => (
              <li key={chip} className={`l-chip flex items-center gap-2 ${CHIP_TONES[index % CHIP_TONES.length]}`}>
                <X size={14} /> <span className="line-through">{chip}</span>
              </li>
            ))}
          </ul>
          <ResultCard animated={false} />
        </div>
        <p className="l-bridge mt-14 text-center">{bridge}</p>
      </div>
    );
  }

  return <PinnedStage bridge={bridge} />;
}

function PinnedStage({ bridge }: { bridge: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, { start: 0, end: 1 });

  return (
    <div ref={ref} className="l-chaos relative h-[220vh]">
      <div className="sticky top-0 mx-auto flex h-[100svh] max-w-7xl flex-col items-center justify-center overflow-hidden px-5 sm:px-8">
        <div className="relative h-[24rem] w-full sm:h-[30rem]" aria-hidden>
          {DEMO.chaosChips.map((chip, index) => {
            const s = SCATTER[index % SCATTER.length];
            const start = 0.06 + index * 0.025;
            const end = 0.46 + index * 0.02;
            return (
              <div key={chip} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div
                  className={`l-chip l-chaos-chip ${CHIP_TONES[index % CHIP_TONES.length]}`}
                  style={vars({ x: s.x, y: s.y, r: s.r, s: start, e: end })}
                >
                  {chip}
                </div>
              </div>
            );
          })}

          <div className="absolute inset-0 grid place-items-center">
            <div className="l-chaos-card w-full max-w-md">
              <ResultCard animated />
            </div>
          </div>
        </div>

        <p className="l-bridge l-chaos-bridge mt-6 text-center sm:mt-10">{bridge}</p>
      </div>
    </div>
  );
}

function ResultCard({ animated }: { animated: boolean }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-[0_30px_70px_-30px_rgba(3,21,45,0.45)] ring-1 ring-slate-200 sm:p-7" aria-hidden>
      <div className="flex items-center gap-3">
        <LogoMark size={36} />
        <p className="text-lg font-semibold tracking-tight">{DEMO.orderTitle}</p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-2.5">
        {DEMO.orderItems.map((item, index) => (
          <li
            key={item}
            className={`flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[0.8rem] font-medium text-slate-700 sm:py-2.5 sm:text-sm ${animated ? "l-chaos-item" : ""}`}
            style={animated ? vars({ s: 0.56 + index * 0.04 }) : undefined}
          >
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <Check size={12} strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
