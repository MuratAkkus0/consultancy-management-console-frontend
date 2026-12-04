import { ArrowRight, Check } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import HeroMockup from "./HeroMockup";

/**
 * Above-the-fold hero. Pure server markup + CSS motion so the headline (the
 * LCP element) paints immediately without waiting for JavaScript.
 */
export default async function Hero({ contactHref }: { contactHref: string }) {
  const t = await getTranslations("landing.hero");
  const points = t.raw<string[]>("points");

  return (
    <section id="top" className="l-hero overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="l-hero-grid" aria-hidden />
      <div className="l-aurora l-aurora-1" aria-hidden />
      <div className="l-aurora l-aurora-2" aria-hidden />
      <div className="l-aurora l-aurora-3" aria-hidden />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        <div>
          <p className="l-eyebrow l-hero-fade" style={{ color: "var(--l-amber)" }}>
            {t("eyebrow")}
          </p>
          <h1 className="mt-5 text-[2.5rem] font-bold leading-[1.04] tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
            {t("titleLead")}{" "}
            <span className="l-gradient-text">{t("titleHighlight")}</span>
          </h1>
          <p
            className="l-hero-fade mt-6 max-w-xl text-lg leading-relaxed text-slate-300"
            style={{ ["--d" as string]: "120ms" }}
          >
            {t("subtitle")}
          </p>
          <div
            className="l-hero-fade mt-9 flex flex-col gap-3 sm:flex-row"
            style={{ ["--d" as string]: "220ms" }}
          >
            <a href={contactHref} className="l-btn l-btn-primary">
              {t("primaryCta")} <ArrowRight size={18} className="l-arrow" aria-hidden />
            </a>
            <a href="#how" className="l-btn l-btn-ghost-dark">
              {t("secondaryCta")}
            </a>
          </div>
          <ul
            className="l-hero-fade mt-9 grid gap-2.5 text-sm text-slate-300 sm:grid-cols-1"
            style={{ ["--d" as string]: "320ms" }}
          >
            {points.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                  <Check size={13} strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <HeroMockup />
      </div>
    </section>
  );
}
