"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import {
  CalendarCheck,
  ClipboardList,
  FileSearch,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useTranslations } from "@/i18n/client";
import decisionImage from "@/public/landing/decision-graduates-caps.webp";
import { activeStepIndex } from "@/lib/landing";
import { usePrefersReducedMotion, useScrollProgress } from "./scroll-hooks";
import { DEMO } from "./demo-data";

const STEP_ICONS = [UserPlus, ClipboardList, UserCheck, FileSearch, CalendarCheck, GraduationCap];

type Step = { title: string; text: string };

/**
 * Animated pipeline of a student's journey. A progress rail fills as the
 * visitor scrolls and each step lights up when the rail reaches it.
 */
export default function JourneyFlow() {
  const t = useTranslations("landing");
  const steps = t.raw<Step[]>("how.steps");
  const reduce = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const stepCount = steps.length;

  // React bails out of the re-render while the active step stays the same.
  useScrollProgress(trackRef, {
    start: 0.75,
    end: 0.55,
    enabled: !reduce,
    onChange: (value) => setActive(activeStepIndex(value, stepCount)),
  });

  const isActive = (index: number) => reduce || index <= active;

  return (
    <section id="how" className="bg-white py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="l-eyebrow">{t("nav.how")}</p>
          <h2 className="l-h2 mt-4">{t("how.title")}</h2>
          <p className="mt-8 hidden text-7xl font-bold tracking-tighter text-orange-600 lg:block" aria-hidden>
            {String(reduce ? stepCount : Math.max(active, 0) + 1).padStart(2, "0")}
            <span className="text-3xl text-slate-500"> / {String(steps.length).padStart(2, "0")}</span>
          </p>
        </div>

        <div
          ref={trackRef}
          className="l-journey relative pl-14 sm:pl-16"
          style={reduce ? ({ "--p": 1 } as CSSProperties) : undefined}
        >
          {/* Rail */}
          <div className="absolute bottom-6 left-[1.2rem] top-6 w-[3px] rounded-full bg-slate-100 sm:left-[1.45rem]" aria-hidden>
            <div className="l-journey-fill h-full w-full rounded-full bg-gradient-to-b from-amber-400 via-orange-500 to-rose-500" />
            {!reduce && (
              <span className="l-journey-dot absolute left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500 shadow-[0_0_0_6px_rgba(249,115,22,0.2),0_0_24px_rgba(249,115,22,0.8)]" />
            )}
          </div>

          <ol className="space-y-5">
          {steps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? ShieldCheck;
            return (
              <li key={step.title} className="l-step relative" data-active={isActive(index)}>
                <span className="l-step-dot absolute -left-14 top-3 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200 sm:-left-16 sm:h-12 sm:w-12">
                  <Icon size={18} aria-hidden />
                </span>
                <div className="l-step-card rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
                  <p className="text-xs font-semibold tabular-nums text-orange-700">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-slate-600">{step.text}</p>
                  {index === stepCount - 1 && (
                    <div className="l-step-photo relative mt-4 aspect-[2/1] overflow-hidden rounded-xl" aria-hidden>
                      <Image
                        src={decisionImage}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 36rem, 90vw"
                        className="object-cover object-top"
                        placeholder="blur"
                      />
                      <span className="l-stamp absolute bottom-3 right-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
                        {DEMO.status.accepted}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          </ol>
        </div>
      </div>
    </section>
  );
}
