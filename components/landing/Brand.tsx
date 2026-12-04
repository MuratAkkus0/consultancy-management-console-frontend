import Image from "next/image";
import { Bell, Globe, MonitorSmartphone, Smartphone, SquarePlus } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import { DEMO } from "./demo-data";
import studentImage from "@/public/landing/student-phone-notification.webp";

const POINT_ICONS = [Globe, Smartphone, MonitorSmartphone];

/**
 * "Your platform. Your brand.": the same login screen cycles through three
 * fictional consultancy brands (CSS only), next to a student who gets a push
 * notification on the phone.
 */
export default async function Brand() {
  const t = await getTranslations("landing.brandSection");
  const points = t.raw<string[]>("points");

  return (
    <section id="brand" className="overflow-hidden bg-[var(--l-paper)] py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div className="l-reveal">
          <h2 className="l-h2">{t("title")}</h2>
          <p className="l-lead mt-4 max-w-xl">{t("subtitle")}</p>
          <ul className="mt-8 grid gap-3">
            {points.map((point, index) => {
              const Icon = POINT_ICONS[index] ?? Globe;
              return (
                <li key={point} className="l-card flex items-center gap-4 p-4">
                  <span className="l-icon-badge shrink-0">
                    <Icon size={20} aria-hidden />
                  </span>
                  <span className="font-medium text-slate-800">{point}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-lg" aria-hidden>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-[0_30px_70px_-30px_rgba(3,21,45,0.5)]">
            <Image
              src={studentImage}
              alt=""
              fill
              sizes="(min-width: 1024px) 32rem, 90vw"
              className="object-cover"
              placeholder="blur"
            />
          </div>

          {/* Push notification */}
          <div className="l-push absolute -top-5 right-3 w-64 sm:-right-6">
            <div className="flex items-start gap-3 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-2xl ring-1 ring-slate-900/5 backdrop-blur">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-600 text-white">
                <Bell size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold">{DEMO.push.title}</p>
                <p className="text-[11px] leading-snug text-slate-500">{DEMO.push.text}</p>
              </div>
            </div>
          </div>

          {/* White-label login card */}
          <div className="absolute -bottom-10 left-3 w-60 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 sm:-left-8">
            <div className="l-brand-cycle relative h-9">
              {DEMO.brands.map((brand, index) => (
                <div
                  key={brand.name}
                  className="l-brand absolute inset-0 flex items-center gap-2.5"
                  style={{ ["--i" as string]: index }}
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-lg"
                    style={{ background: `linear-gradient(135deg, ${brand.from}, ${brand.to})` }}
                  />
                  <span className="text-[0.8rem] font-semibold leading-tight">{brand.name}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-700">{DEMO.login.title}</p>
            <div className="mt-2 space-y-1.5">
              <div className="rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 ring-1 ring-slate-200">{DEMO.login.email}</div>
              <div className="rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 ring-1 ring-slate-200">{DEMO.login.password}</div>
            </div>
            <div className="l-brand-button mt-2.5 h-7 rounded-md" />
          </div>

          {/* Add to home screen */}
          <div className="absolute -bottom-4 right-4 flex items-center gap-2 rounded-full bg-[var(--l-navy)] px-3.5 py-2 text-xs font-semibold text-white shadow-xl">
            <SquarePlus size={14} /> {DEMO.addToHome}
          </div>
        </div>
      </div>
    </section>
  );
}
