"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FileText, Lock, SearchX } from "lucide-react";
import { linkSecondsLeft, formatCountdown } from "@/lib/landing";
import { DEMO } from "./demo-data";
import passportImage from "@/public/landing/documents-passport.webp";

/** One demo cycle: the 5-minute link runs down (sped up), then holds "expired". */
const CYCLE_MS = 9000;
const RUN_MS = 6000;
const RING = 2 * Math.PI * 22;

/**
 * Decorative "vault": a passport document sits in private storage, its
 * personal download link counts down from 5:00 and expires, and a consultant
 * who is not assigned to the student gets "not found". Loops while on screen;
 * reduced motion shows a static frame.
 */
export default function VaultDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let startedAt = 0;
    const tick = (now: number) => {
      if (!startedAt) startedAt = now;
      setElapsed((now - startedAt) % CYCLE_MS);
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !frame) {
        startedAt = 0;
        frame = requestAnimationFrame(tick);
      } else if (!entry?.isIntersecting && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }, { threshold: 0.3 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const seconds = linkSecondsLeft(elapsed, RUN_MS);
  const expired = seconds === 0;
  const foreignStage = elapsed > RUN_MS * 0.55;

  return (
    <div ref={ref} className="l-reveal-scale relative mx-auto w-full min-w-0 max-w-md" aria-hidden>
      <div className="l-glass overflow-hidden p-5 sm:p-6">
        <div className="relative aspect-[2/1] overflow-hidden rounded-2xl">
          <Image
            src={passportImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 28rem, 90vw"
            className="object-cover"
            placeholder="blur"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgb(3_21_45/0.85)] via-[rgb(3_21_45/0.25)] to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-3">
            <span className="grid h-10 w-9 place-items-center rounded-md bg-white text-rose-600">
              <FileText size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{DEMO.vault.file}</p>
              <p className="flex items-center gap-1 text-xs text-slate-300">
                <Lock size={11} /> {DEMO.vault.storage}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10">
          <svg width="52" height="52" viewBox="0 0 52 52" className="shrink-0 -rotate-90">
            <circle cx="26" cy="26" r="22" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="4" />
            <circle
              cx="26"
              cy="26"
              r="22"
              fill="none"
              stroke={expired ? "#fb7185" : "#fbbf24"}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - seconds / 300)}
            />
          </svg>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{DEMO.vault.link}</p>
            <p className={`text-lg font-bold tabular-nums ${expired ? "text-rose-300" : "text-amber-200"}`}>
              {expired ? DEMO.vault.expired : formatCountdown(seconds)}
            </p>
          </div>
        </div>

        <div
          className="l-foreign mt-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10"
          data-gone={foreignStage}
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-xs font-bold">{DEMO.vault.foreignInitials}</span>
          <p className="min-w-0 flex-1 truncate text-sm text-slate-300">{DEMO.vault.foreign}</p>
          <span className="flex items-center gap-1 rounded-full bg-rose-400/15 px-2.5 py-1 text-xs font-semibold text-rose-200">
            <SearchX size={13} /> {DEMO.vault.notFound}
          </span>
        </div>
      </div>
    </div>
  );
}
