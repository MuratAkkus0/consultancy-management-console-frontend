import { ArrowRight } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import BeforeAfter from "./BeforeAfter";
import CountUp from "./CountUp";

type Row = { before: string; after: string };
type Fact = { value: number; label: string };

/**
 * "Why it pays off": a before/after split, the before → after table and
 * counters that only count product facts (no invented time or ROI figures).
 */
export default async function Value() {
  const t = await getTranslations("landing.value");
  const rows = t.raw<Row[]>("rows");
  const facts = t.raw<Fact[]>("facts");

  return (
    <section id="value" className="bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="l-h2 l-reveal mx-auto max-w-3xl text-center">{t("title")}</h2>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <BeforeAfter before={t("before")} after={t("after")} />

          <div className="l-reveal">
            <table className="w-full border-separate border-spacing-y-2 text-left text-[0.95rem]">
              <thead>
                <tr className="text-xs font-semibold uppercase tracking-wide">
                  <th scope="col" className="w-[45%] px-3 pb-1 text-rose-700">{t("before")}</th>
                  <th scope="col" className="pb-1 pl-9 pr-3 text-emerald-700">{t("after")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.before} className="l-value-row">
                    <td className="rounded-l-xl bg-rose-50/70 px-3 py-3 text-slate-600">{row.before}</td>
                    <td className="relative rounded-r-xl bg-emerald-50/70 py-3 pl-9 pr-3 font-medium text-slate-800">
                      <ArrowRight size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-orange-500" aria-hidden />
                      {row.after}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-sm leading-relaxed text-slate-500">{t("note")}</p>
          </div>
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-6 border-t border-slate-100 pt-10 sm:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="text-center">
              <dt className="sr-only">{fact.label}</dt>
              <dd>
                <p className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                  <CountUp value={fact.value} className="tabular-nums" />
                </p>
                <p className="mt-1 text-sm text-slate-600" aria-hidden>{fact.label}</p>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
