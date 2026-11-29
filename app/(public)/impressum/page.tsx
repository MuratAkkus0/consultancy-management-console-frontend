import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { ProvideSections } from "@/i18n/ProvideSections";
import { PageBanner } from "@/components/pagebanner/PageBanner";
import { SITE_URL } from "@/lib/site-config";

type Section = {
  title: string;
  content: string;
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.impressum");
  return {
    title: t("title"),
    description: t("description"),
    alternates: { canonical: `${SITE_URL}/impressum` },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: `${SITE_URL}/impressum`,
      type: "website",
    },
  };
}

export default async function ImpressumPage() {
  const t = await getTranslations("impressum");

  const sections = t.raw<Section[]>("sections") ?? [];

  return (
    <ProvideSections sections={["impressum"]}>
      <PageBanner
        namespace="impressum"
        badgeKey="header.badge"
        titleKey="header.title"
        subtitleKey="header.subtitle"
        iconName="FileText"
        image="/images/banners/legal.jpg"
      />

      <section className="py-16 md:py-24">
        <div className="container">
          <div className="max-w-3xl mx-auto">
            {sections.map((section, i) => {
              const paragraphs = (section.content ?? "")
                .split("\n")
                .map((p) => p.trim())
                .filter(Boolean);

              return (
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
                      {paragraphs.map((paragraph, j) => (
                        <p
                          key={j}
                          className="mb-3 leading-relaxed text-muted last:mb-0"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </ProvideSections>
  );
}
