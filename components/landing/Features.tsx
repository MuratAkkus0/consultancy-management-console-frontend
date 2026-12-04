import {
  BookOpen,
  CalendarCheck,
  CircleCheckBig,
  ClipboardCheck,
  GraduationCap,
  MessagesSquare,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getTranslations } from "@/i18n/server";
import SpotlightCard from "./SpotlightCard";
import { DEMO } from "./demo-data";

type Feature = { key: string; title: string; text: string };

const ICONS: Record<string, LucideIcon> = {
  checklist: ClipboardCheck,
  review: CircleCheckBig,
  applications: GraduationCap,
  appointments: CalendarCheck,
  messages: MessagesSquare,
  capacity: UsersRound,
  courses: BookOpen,
  payments: Wallet,
};

const DEMOS: Record<string, () => React.ReactElement> = {
  checklist: ChecklistDemo,
  review: ReviewDemo,
  applications: ApplicationDemo,
  appointments: CalendarDemo,
  messages: ChatDemo,
  capacity: CapacityDemo,
};

/**
 * Bento grid of the eight features. Six tiles carry a looping micro demo
 * (pure CSS, demo data); reduced motion shows each demo in its end state.
 */
export default async function Features() {
  const t = await getTranslations("landing");
  const items = t.raw<Feature[]>("features.items");

  return (
    <section id="features" className="bg-[var(--l-paper)] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="l-reveal max-w-2xl">
          <p className="l-eyebrow">{t("nav.features")}</p>
          <h2 className="l-h2 mt-4">{t("features.title")}</h2>
        </div>

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => {
            const Icon = ICONS[item.key] ?? ClipboardCheck;
            const Demo = DEMOS[item.key];
            return (
              <li key={item.key} className={`l-reveal-scale ${index === 0 ? "lg:col-span-2" : ""}`}>
                <SpotlightCard className="flex h-full flex-col p-6 sm:p-7">
                  <span className="l-icon-badge">
                    <Icon size={20} aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{item.text}</p>
                  {Demo && (
                    <div className="mt-auto pt-6">
                      <Demo />
                    </div>
                  )}
                </SpotlightCard>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Checklist that ticks itself off, row by row. */
function ChecklistDemo() {
  return (
    <ul className="grid gap-1.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-2" aria-hidden>
      {DEMO.docs.map((doc, index) => (
        <li key={doc} className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-xs font-medium text-slate-700 ring-1 ring-slate-100">
          <span className="l-tick grid h-4 w-4 place-items-center rounded border border-slate-300" style={{ ["--d" as string]: `${index * 0.6}s` }}>
            <svg width="10" height="10" viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          {doc}
        </li>
      ))}
    </ul>
  );
}

/** An approve button pulses and the status turns green. */
function ReviewDemo() {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3" aria-hidden>
      <span className="flex-1 truncate text-xs font-medium text-slate-700">{DEMO.docs[1]}</span>
      <span className="l-approve rounded-full px-2.5 py-1 text-[11px] font-semibold">
        <span className="l-approve-before">{DEMO.status.pending}</span>
        <span className="l-approve-after">{DEMO.status.approved}</span>
      </span>
    </div>
  );
}

/** Application card moves from "applied" to "accepted". */
function ApplicationDemo() {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3" aria-hidden>
      <GraduationCap size={16} className="shrink-0 text-slate-500" />
      <span className="flex-1 truncate text-xs font-medium text-slate-700">{DEMO.application}</span>
      <span className="l-swap-loop text-[11px] font-semibold">
        <span className="rounded-full bg-sky-100 px-2.5 py-1 text-sky-800">{DEMO.status.applied}</span>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">{DEMO.status.accepted}</span>
      </span>
    </div>
  );
}

/** Two slots and an overlapping booking that bounces off with a conflict badge. */
function CalendarDemo() {
  return (
    <div className="relative h-24 overflow-hidden rounded-xl bg-slate-50 p-3" aria-hidden>
      <div className="grid h-full grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="rounded-md bg-white ring-1 ring-slate-100" />
        ))}
      </div>
      <div className="absolute left-[23%] top-4 h-8 w-[17%] rounded-md bg-sky-500/90 shadow" />
      <div className="absolute left-[61%] top-11 h-9 w-[17%] rounded-md bg-orange-500/90 shadow" />
      <div className="l-calendar-clash absolute left-[23%] top-7 h-8 w-[17%] rounded-md border-2 border-dashed border-rose-400 bg-rose-100/80">
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-rose-600 px-1.5 py-px text-[9px] font-bold text-white">
          {DEMO.conflict}
        </span>
      </div>
    </div>
  );
}

/** A short exchange with a typing indicator. */
function ChatDemo() {
  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs" aria-hidden>
      <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-slate-700 ring-1 ring-slate-100">
        {DEMO.chat.student}
      </p>
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-orange-500 px-3 py-2 font-medium text-white">
        {DEMO.chat.advisor}
      </p>
      <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white py-2 ring-1 ring-slate-100">
        {[0, 1, 2].map((i) => (
          <span key={i} className="l-typing h-1.5 w-1.5 rounded-full bg-slate-400" style={{ ["--d" as string]: `${i * 150}ms` }} />
        ))}
      </div>
    </div>
  );
}

/** A consultant's capacity bar fills up to 5/5 and locks. */
function CapacityDemo() {
  return (
    <div className="rounded-xl bg-slate-50 p-3" aria-hidden>
      <div className="flex items-center justify-between text-xs font-medium text-slate-700">
        <span>
          {DEMO.advisor.name} · {DEMO.capacity}
        </span>
        <span className="tabular-nums">5/5</span>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className="l-cap h-2 rounded-full" style={{ ["--d" as string]: `${i * 0.35}s` }} />
        ))}
      </div>
    </div>
  );
}
