import {
  Bell,
  CalendarCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Upload,
  Users,
} from "lucide-react";
import { DEMO } from "./demo-data";

const NAV_ICONS = [LayoutDashboard, Users, FileText, CalendarCheck, MessageSquare];

/** Time (ms) at which each requested document flips to its final status. */
const DOC_FLIPS = [1000, 1250, 1500, 1750];

/**
 * A rendered, decorative product screen built from demo data only (no real
 * people). It "assembles" piece by piece with staggered CSS animations; with
 * reduced motion it is shown in its final state straight away.
 */
export default function HeroMockup() {
  const nav = DEMO.nav;
  const docs = DEMO.docs;

  return (
    <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none" aria-hidden>
      {/* Window */}
      <div
        className="l-assemble relative overflow-hidden rounded-2xl bg-white text-slate-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.65)] ring-1 ring-white/20"
        style={{ ["--d" as string]: "100ms" }}
      >
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 h-5 flex-1 rounded-md bg-white ring-1 ring-slate-200" />
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
            {DEMO.label}
          </span>
        </div>

        <div className="grid grid-cols-[3.25rem_1fr] sm:grid-cols-[9.5rem_1fr]">
          {/* Sidebar */}
          <div className="border-r border-slate-100 bg-slate-50/70 p-2 sm:p-3">
            {nav.map((label, index) => {
              const Icon = NAV_ICONS[index] ?? FileText;
              const active = index === 2;
              return (
                <div
                  key={label}
                  className={`l-assemble mb-1 flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium ${
                    active ? "bg-orange-500/10 text-orange-700" : "text-slate-600"
                  }`}
                  style={{ ["--d" as string]: `${250 + index * 70}ms` }}
                >
                  <Icon size={15} className="shrink-0" />
                  <span className="hidden truncate sm:inline">{label}</span>
                </div>
              );
            })}
          </div>

          {/* Main */}
          <div className="space-y-3 p-3 sm:p-4">
            <div
              className="l-assemble flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              style={{ ["--d" as string]: "500ms" }}
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-sm font-bold text-white">
                {DEMO.student.initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{DEMO.student.name}</p>
                <p className="truncate text-xs text-slate-500">{DEMO.student.meta}</p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{DEMO.advisor.label}</p>
                <p className="text-xs font-medium">{DEMO.advisor.name}</p>
              </div>
            </div>

            <div
              className="l-assemble rounded-xl border border-slate-100 p-3"
              style={{ ["--d" as string]: "700ms" }}
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700">{DEMO.checklist}</p>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="l-bar h-full w-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                    style={{ ["--d" as string]: "950ms" }}
                  />
                </div>
              </div>
              <ul className="space-y-1.5">
                {docs.map((doc, index) => {
                  const flip = DOC_FLIPS[index] ?? 1800;
                  const last = index === docs.length - 1;
                  return (
                    <li
                      key={doc}
                      className="l-assemble flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2"
                      style={{ ["--d" as string]: `${850 + index * 90}ms` }}
                    >
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-white ring-1 ring-slate-200">
                        {last ? (
                          <Upload size={13} className="text-sky-600" />
                        ) : (
                          <svg className="l-check" width="14" height="14" viewBox="0 0 24 24" style={{ ["--d" as string]: `${flip}ms` }}>
                            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="flex-1 truncate text-xs font-medium text-slate-700">{doc}</span>
                      <span className="l-status-swap text-[10px] font-semibold">
                        <span
                          className="l-status-before rounded-full bg-slate-200 px-2 py-0.5 text-slate-600"
                          style={{ ["--d" as string]: `${flip}ms` }}
                        >
                          {DEMO.status.pending}
                        </span>
                        <span
                          className={`l-status-after rounded-full px-2 py-0.5 ${
                            last ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800"
                          }`}
                          style={{ ["--d" as string]: `${flip}ms` }}
                        >
                          {last ? DEMO.status.uploaded : DEMO.status.approved}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Floating notification */}
      <div
        className="l-pop absolute -right-2 -top-6 w-60 sm:-right-6"
        style={{ ["--d" as string]: "1700ms" }}
      >
        <div className="l-float flex items-start gap-3 rounded-xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-slate-900/5" style={{ ["--fd" as string]: "0s" }}>
          <span className="l-ping relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange-500 text-white">
            <Bell size={15} className="relative z-10" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">{DEMO.toast.title}</p>
            <p className="text-[11px] leading-snug text-slate-500">{DEMO.toast.text}</p>
          </div>
        </div>
      </div>

      {/* Floating appointment */}
      <div
        className="l-pop absolute -bottom-8 left-2 w-56 sm:-left-8"
        style={{ ["--d" as string]: "1950ms" }}
      >
        <div className="l-float flex items-center gap-3 rounded-xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-slate-900/5" style={{ ["--fd" as string]: "1.5s" }}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-100 text-sky-700">
            <CalendarCheck size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">{DEMO.appointment.title}</p>
            <p className="text-[11px] text-slate-500">{DEMO.appointment.meta}</p>
          </div>
        </div>
      </div>

      {/* Floating application status */}
      <div
        className="l-pop absolute -bottom-4 right-4 hidden sm:block"
        style={{ ["--d" as string]: "2200ms" }}
      >
        <div className="l-float flex items-center gap-2 rounded-full bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xl" style={{ ["--fd" as string]: "0.8s" }}>
          <GraduationCap size={15} />
          {DEMO.application}: {DEMO.status.accepted}
        </div>
      </div>
    </div>
  );
}
