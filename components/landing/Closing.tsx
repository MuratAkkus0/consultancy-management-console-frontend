import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import teamImage from "@/public/landing/team-one-screen.webp";

/** Final call to action: the demo request (mailto with a prefilled subject). */
export default async function Closing({ contactHref }: { contactHref: string }) {
  const t = await getTranslations("landing.cta");

  return (
    <section id="contact" className="px-5 pb-24 pt-4 sm:px-8 sm:pb-32">
      <div className="l-dark l-cta l-reveal-scale relative isolate mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-[2rem] lg:grid-cols-[1.25fr_0.75fr]">
        <div className="l-hero-grid" aria-hidden />
        <div className="l-cta-mesh" aria-hidden />
        <div className="px-6 py-16 text-center sm:px-12 sm:py-20 lg:text-left">
          <h2 className="l-h2 mx-auto max-w-xl lg:mx-0">{t("title")}</h2>
          <p className="l-lead mx-auto mt-4 max-w-lg lg:mx-0">{t("text")}</p>
          <div className="mt-9 flex justify-center lg:justify-start">
            <a href={contactHref} className="l-btn l-btn-primary l-magnetic !min-h-14 !px-8 text-base">
              {t("primary")} <ArrowRight size={18} className="l-arrow" aria-hidden />
            </a>
          </div>
        </div>
        <div className="relative hidden min-h-[22rem] lg:block" aria-hidden>
          <Image
            src={teamImage}
            alt=""
            fill
            sizes="24rem"
            className="object-cover object-top"
            placeholder="blur"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--l-navy)] via-[rgb(3_21_45/0.25)] to-transparent" />
        </div>
      </div>
    </section>
  );
}
