import { list, str } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { ContentBanner, CtaBlock, SectionHeading, StatGrid } from "./common";

export default function AboutView({ content }: { content: PageContent }) {
  const values = list(content, "values.items");
  const team = list(content, "team.items");
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.subtitle")}
      />

      <section className="py-16">
        <div className="container grid gap-6 md:grid-cols-2">
          {(["mission", "vision"] as const).map((key) =>
            str(content, `${key}.title`) || str(content, `${key}.text`) ? (
              <article key={key} className="rounded-card border border-line bg-white p-8 shadow-card">
                <h2 className="text-2xl font-bold text-ink">{str(content, `${key}.title`)}</h2>
                <p className="mt-3 leading-relaxed text-muted">{str(content, `${key}.text`)}</p>
              </article>
            ) : null,
          )}
        </div>
      </section>

      <section className="pb-16">
        <div className="container">
          <StatGrid items={list(content, "stats")} />
        </div>
      </section>

      {values.length > 0 && (
        <section className="bg-canvas py-16">
          <div className="container">
            <SectionHeading title={str(content, "values.title")} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {values.map((value, i) => (
                <article key={i} className="rounded-card bg-white p-6 shadow-card">
                  <h3 className="font-bold text-ink">{str(value, "title")}</h3>
                  <p className="mt-2 text-muted">{str(value, "desc")}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {team.length > 0 && (
        <section className="py-16">
          <div className="container">
            <SectionHeading title={str(content, "team.title")} />
            <div className="grid gap-6 md:grid-cols-3">
              {team.map((member, i) => (
                <article key={i} className="rounded-card border border-line bg-white p-6 text-center shadow-card">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-xl font-bold text-primary-dark">
                    {str(member, "name").slice(0, 1)}
                  </div>
                  <h3 className="mt-4 font-bold text-ink">{str(member, "name")}</h3>
                  <p className="text-sm font-medium text-primary">{str(member, "role")}</p>
                  <p className="mt-2 text-muted">{str(member, "desc")}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBlock title={str(content, "cta.title")} subtitle={str(content, "cta.subtitle")} button={str(content, "cta.button")} />
    </>
  );
}
