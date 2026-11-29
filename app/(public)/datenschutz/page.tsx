import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "@/i18n/server";
import { ProvideSections } from "@/i18n/ProvideSections";
import { PageBanner } from "@/components/pagebanner/PageBanner";
import { SITE_URL } from "@/lib/site-config";

type Section = {
  title: string;
  content: string;
};

function renderContent(content: string): ReactNode[] {
  const lines = (content ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const nodes: ReactNode[] = [];
  let list: string[] = [];

  const flushList = () => {
    if (!list.length) return;
    nodes.push(
      <ul
        key={`ul-${nodes.length}`}
        className="mb-4 list-disc space-y-1 pl-6 text-muted"
      >
        {list.map((item, k) => (
          <li key={k} className="leading-relaxed">
            {item.replace(/^-\s*/, "")}
          </li>
        ))}
      </ul>,
    );
    list = [];
  };

  lines.forEach((line) => {
    if (line.startsWith("- ")) {
      list.push(line);
    } else {
      flushList();
      nodes.push(
        <p key={`p-${nodes.length}`} className="mb-3 leading-relaxed text-muted">
          {line}
        </p>,
      );
    }
  });
  flushList();

  return nodes;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.datenschutz");
  return {
    title: t("title"),
    description: t("description"),
    alternates: { canonical: `${SITE_URL}/datenschutz` },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: `${SITE_URL}/datenschutz`,
      type: "website",
    },
  };
}

export default async function DatenschutzPage() {
  const t = await getTranslations("datenschutz");

  const sections = t.raw<Section[]>("sections") ?? [];

  return (
    <ProvideSections sections={["datenschutz"]}>
      <PageBanner
        namespace="datenschutz"
        badgeKey="header.badge"
        titleKey="header.title"
        subtitleKey="header.subtitle"
        iconName="Shield"
        image="/images/banners/legal.jpg"
      />

      <section className="py-16 md:py-24">
        <div className="container">
          <div className="max-w-3xl mx-auto">
            {sections.map((section, i) => (
              <article
                key={i}
                className={i > 0 ? "mt-12 border-t border-line pt-10" : ""}
              >
                <div className="flex items-start gap-4">
                  <span className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {section.title && (
                      <h2 className="mb-4 text-xl font-bold text-ink md:text-2xl">
                        {section.title}
                      </h2>
                    )}
                    {renderContent(section.content)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </ProvideSections>
  );
}
