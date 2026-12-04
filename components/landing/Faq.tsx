import { Plus } from "lucide-react";
import { getTranslations } from "@/i18n/server";

type Item = { q: string; a: string };

/** Calm accordion built on native <details>; works without JavaScript. */
export default async function Faq() {
  const t = await getTranslations("landing");
  const items = t.raw<Item[]>("faq.items");

  return (
    <section id="faq" className="bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <h2 className="l-h2 text-center">{t("nav.faq")}</h2>
        <div className="mt-12 divide-y divide-slate-200 border-y border-slate-200">
          {items.map((item) => (
            <details key={item.q} name="landing-faq" className="l-faq group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[1.05rem] font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="l-faq-icon grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-700">
                  <Plus size={16} aria-hidden />
                </span>
              </summary>
              <p className="pb-6 pr-12 leading-relaxed text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
