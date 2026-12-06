"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { GraduationCap, ShieldCheck, Users } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { DEMO } from "./demo-data";

type Role = { name: string; text: string };

const ROLE_ICONS = [ShieldCheck, Users, GraduationCap];
const VIEW_TITLES = [DEMO.roleViews.admin, DEMO.roleViews.advisor, DEMO.roleViews.student];
const AUTO_ADVANCE_MS = 4500;

/**
 * "One system, three views": the same case list as the admin sees it (every
 * case), as a consultant sees it (only assigned students; the rest fade out,
 * visualising the access rule) and as a student sees it (their own case on
 * the phone). Advances by itself while on screen (pausing while hovered or
 * focused) until the visitor picks a tab; reduced motion never auto-advances.
 */
export default function RoleSwitcher() {
  const t = useTranslations("landing.solution");
  const roles = t.raw<Role[]>("roles");
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  // Auto-advance waits while the pointer or keyboard focus is inside the section.
  const pausedRef = useRef(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const node = sectionRef.current;
    if (pinned || !node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !timer) {
          timer = setInterval(() => {
            if (!pausedRef.current) setActive((i) => (i + 1) % roles.length);
          }, AUTO_ADVANCE_MS);
        } else if (!entry?.isIntersecting && timer) {
          clearInterval(timer);
          timer = undefined;
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [pinned, roles.length]);

  const select = (index: number, focus = false) => {
    setPinned(true);
    setActive(index);
    if (focus) tabRefs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = roles.length - 1;
    const keys: Record<string, number> = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowDown: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (event.key in keys) {
      event.preventDefault();
      select(keys[event.key]!, true);
    }
  };

  const role = roles[active] ?? roles[0]!;

  return (
    <section
      ref={sectionRef}
      id="solution"
      className="overflow-hidden bg-white py-24 sm:py-32"
      onPointerEnter={() => (pausedRef.current = true)}
      onPointerLeave={() => (pausedRef.current = false)}
      onFocus={() => (pausedRef.current = true)}
      onBlur={() => (pausedRef.current = false)}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        <div>
          <h2 className="l-h2">{t("title")}</h2>
          <p className="l-lead mt-4 max-w-xl">{t("subtitle")}</p>

          <div
            role="tablist"
            aria-label={t("title")}
            className="mt-9 inline-flex flex-wrap gap-1.5 rounded-full bg-slate-100 p-1.5"
            onKeyDown={onKeyDown}
          >
            {roles.map((item, index) => {
              const Icon = ROLE_ICONS[index] ?? Users;
              const selected = index === active;
              return (
                <button
                  key={item.name}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`role-tab-${index}`}
                  aria-selected={selected}
                  aria-controls="role-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(index)}
                  className={`l-role-tab inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                    selected ? "bg-white text-slate-900 shadow" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon size={16} aria-hidden />
                  {item.name}
                </button>
              );
            })}
          </div>

          <div
            id="role-panel"
            role="tabpanel"
            aria-labelledby={`role-tab-${active}`}
            className="mt-6 min-h-[7.5rem] max-w-xl"
          >
            <p key={active} className="l-role-text text-[1.05rem] leading-relaxed text-slate-700">
              {role.text}
            </p>
          </div>
        </div>

        <RoleScreen active={active} />
      </div>
    </section>
  );
}

/** Decorative device frame that morphs between the three role views. */
function RoleScreen({ active }: { active: number }) {
  const student = active === 2;

  return (
    <div className="relative flex min-h-[29rem] items-center justify-center" aria-hidden>
      <div className="absolute inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary-light via-primary-soft to-sky-100 blur-2xl" />
      <div className="l-role-frame overflow-hidden bg-white shadow-[0_40px_80px_-40px_rgba(3,21,45,0.55)] ring-1 ring-slate-200" data-student={student}>
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">{VIEW_TITLES[active]}</p>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
            {DEMO.label}
          </span>
        </div>

        {student ? (
          <div className="l-role-swap space-y-2.5 p-4">
            <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 p-4 text-white">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 text-sm font-bold">
                {DEMO.student.initials}
              </span>
              <div>
                <p className="text-sm font-semibold">{DEMO.student.name}</p>
                <p className="text-xs text-white/80">{DEMO.student.meta}</p>
              </div>
            </div>
            {DEMO.studentView.map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="text-xs font-semibold text-slate-600">{item.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <ul className="l-role-swap divide-y divide-slate-100">
            {DEMO.cases.map((row) => {
              const hidden = active === 1 && !row.mine;
              return (
                <li key={row.name} className="l-role-row flex items-center gap-3 px-4 py-3" data-hidden={hidden}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    {row.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{row.name}</p>
                    <p className="truncate text-xs text-slate-500">{row.meta}</p>
                  </div>
                  <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 sm:inline">
                    {row.status}
                  </span>
                  {active === 1 && row.mine && (
                    <span className="rounded-full bg-primary-light px-2 py-0.5 text-[10px] font-semibold text-primary-dark">
                      {DEMO.advisor.name}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
