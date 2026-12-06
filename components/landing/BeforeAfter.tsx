"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { LogoMark } from "./LandingHeader";
import { DEMO } from "./demo-data";
import { usePrefersReducedMotion, useScrollProgress } from "./scroll-hooks";
import beforeImage from "@/public/landing/before-messy-desk.webp";

/**
 * Before/after split: scrolling moves the divider across the messy "before"
 * photo and reveals the tidy "after" screen (demo data). Decorative; the
 * table next to it carries the content. Reduced motion shows a fixed 50/50.
 */
export default function BeforeAfter({ before, after }: { before: string; after: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  useScrollProgress(ref, { start: 0.9, end: 0.35, enabled: !reduce });

  return (
    <div
      ref={ref}
      className="l-split relative aspect-[4/3] overflow-hidden rounded-3xl shadow-[0_30px_70px_-30px_rgba(3,21,45,0.5)] ring-1 ring-slate-200"
      style={reduce ? ({ "--p": 0.5 } as CSSProperties) : undefined}
      aria-hidden
    >
      {/* After: the tidy screen underneath */}
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-primary-soft p-6">
        <div className="w-full max-w-xs rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200">
          <div className="flex items-center gap-2.5">
            <LogoMark size={28} />
            <p className="text-sm font-semibold">{DEMO.orderTitle}</p>
          </div>
          <ul className="mt-3 space-y-1.5">
            {DEMO.docs.map((doc) => (
              <li key={doc} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <Check size={13} className="text-emerald-600" strokeWidth={3} /> {doc}
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  {DEMO.status.approved}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <span className="absolute bottom-4 right-4 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
          {after}
        </span>
      </div>

      {/* Before: the photo on top, clipped by the divider */}
      <div className="l-split-before absolute inset-0">
        <Image
          src={beforeImage}
          alt=""
          fill
          sizes="(min-width: 1024px) 40vw, 90vw"
          className="object-cover"
          placeholder="blur"
        />
        <span className="absolute bottom-4 left-4 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
          {before}
        </span>
      </div>

      <div className="l-split-handle absolute inset-y-0 w-1 bg-white shadow-[0_0_20px_rgba(0,0,0,0.35)]">
        <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow-lg">
          ⇆
        </span>
      </div>
    </div>
  );
}
