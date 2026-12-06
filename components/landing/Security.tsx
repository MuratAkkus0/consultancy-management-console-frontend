import { EyeOff, FolderLock, KeyRound, Link2, MessageSquareLock, UserX } from "lucide-react";
import { getTranslations } from "@/i18n/server";
import VaultDemo from "./VaultDemo";

type Point = { title: string; text: string };

const POINT_ICONS = [EyeOff, FolderLock, Link2, MessageSquareLock, UserX, KeyRound];

export default async function Security() {
  const t = await getTranslations("landing");
  const points = t.raw<Point[]>("security.points");

  return (
    <section id="security" className="l-dark py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="l-reveal min-w-0">
            <p className="l-eyebrow" style={{ color: "var(--l-amber)" }}>{t("nav.security")}</p>
            <h2 className="l-h2 mt-4">{t("security.title")}</h2>
            <p className="l-lead mt-4 max-w-xl">{t("security.subtitle")}</p>
          </div>
          <VaultDemo />
        </div>

        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {points.map((point, index) => {
            const Icon = POINT_ICONS[index] ?? KeyRound;
            return (
              <li key={point.title} className="l-glass l-reveal p-6">
                <Icon size={22} className="text-brand-300" aria-hidden />
                <h3 className="mt-4 font-semibold">{point.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{point.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
