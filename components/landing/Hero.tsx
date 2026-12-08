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
    <section id="top" className="l-hero overflow-hidden pb-16 pt-12 sm:pb-20 sm:pt-20">
      <div className="l-hero-grid" aria-hidden />

      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="l-eyebrow l-hero-fade">
            {t("eyebrow")}
          </p>
          <h1 className="mt-5 text-[2.5rem] font-bold leading-[1.04] tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
            {t("titleLead")}{" "}
            <span className="l-gradient-text">{t("titleHighlight")}</span>
          </h1>
          <p
            className="l-hero-fade mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-700"
            style={{ ["--d" as string]: "120ms" }}
          >
            {t("subtitle")}
          </p>
          <div
            className="l-hero-fade mt-7 flex flex-col justify-center gap-3 sm:flex-row"
            style={{ ["--d" as string]: "220ms" }}
          >
            <a href={contactHref} className="l-btn l-btn-primary">
              {t("primaryCta")} <ArrowRight size={18} className="l-arrow" aria-hidden />
            </a>
            <a href="#how" className="l-btn l-btn-ghost">
              {t("secondaryCta")}
            </a>
          </div>
          <ul
            className="l-hero-fade mx-auto mt-7 flex w-fit flex-col gap-3 text-left text-sm text-slate-700 lg:flex-row lg:flex-wrap lg:justify-center lg:gap-x-5"
            style={{ ["--d" as string]: "320ms" }}
          >
            {points.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <span className="grid h-5 w-5 place-items-center rounded-full shrink-0 bg-emerald-100 text-emerald-800">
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
