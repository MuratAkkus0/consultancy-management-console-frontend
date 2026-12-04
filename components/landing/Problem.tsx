import Image from "next/image";
import { FileQuestion, MessagesSquare, Repeat, ShieldAlert } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import ChaosToOrder from "./ChaosToOrder";
import problemImage from "@/public/landing/problem-overwhelmed-paperwork.webp";

type Card = { title: string; text: string };

const CARD_ICONS = [MessagesSquare, FileQuestion, Repeat, ShieldAlert];

/**
 * "That's us": four pain points, then the scroll-scrubbed stage in which the
 * scattered tools snap into one checklist and the bridge line appears.
 */
export default async function Problem() {
  const t = await getTranslations("landing.problem");
  const cards = t.raw<Card[]>("cards");

  return (
    <section id="problem" className="bg-[var(--l-paper)] pt-24 sm:pt-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="l-reveal">
            <h2 className="l-h2">{t("title")}</h2>
            <p className="l-lead mt-4 max-w-xl">{t("intro")}</p>
          </div>
          <div className="l-reveal-scale relative hidden aspect-[3/2] overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgba(3,21,45,0.5)] sm:block">
            <Image
              src={problemImage}
              alt=""
              fill
              sizes="(min-width: 1024px) 40vw, 90vw"
              className="object-cover"
              placeholder="blur"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[rgb(3_21_45/0.35)] to-transparent" />
          </div>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, index) => {
            const Icon = CARD_ICONS[index] ?? ShieldAlert;
            return (
              <li key={card.title} className="l-card l-reveal p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                  <Icon size={20} aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{card.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{card.text}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <ChaosToOrder bridge={t("bridge")} />
    </section>
  );
}
