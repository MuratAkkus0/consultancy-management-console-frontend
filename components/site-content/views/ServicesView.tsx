import { entries, list, str, strings } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { PAGE_PATHS } from "@/lib/site-content/constants";
import { ContentBanner, ContentIcon, ContentLink, FeatureList } from "./common";

export default function ServicesView({ content }: { content: PageContent }) {
  const cards = list(content, "cards");
  const details = entries(content, "details");
  const infoBtn = str(content, "popup.infoBtn");
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.description")}
      />

      {cards.length > 0 && (
        <section className="py-16">
          <div className="container grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, i) => {
              const id = str(card, "id");
              return (
                <article key={i} className="rounded-card border border-line bg-white p-6 shadow-card">
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <ContentIcon name={str(card, "icon")} />
                  </div>
                  <h2 className="text-lg font-bold text-ink">{str(card, "title")}</h2>
                  <p className="mt-2 text-muted">{str(card, "desc")}</p>
                  {id && str(content, "detailLinkLabel") && (
                    <a href={`#${id}`} className="mt-4 inline-block font-semibold text-orange-600 hover:underline">
                      {str(content, "detailLinkLabel")} →
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {details.length > 0 && (
        <section className="bg-canvas py-16">
          <div className="container space-y-6">
            {details.map(([key, detail]) => (
              <article key={key} id={key} className="scroll-mt-24 rounded-card bg-white p-8 shadow-card">
                <h2 className="flex items-center gap-3 text-2xl font-bold text-ink">
                  <ContentIcon name={str(detail, "iconClass")} className="h-6 w-6 text-orange-600" />
                  {str(detail, "title")}
                </h2>
                <p className="mt-3 text-muted">{str(detail, "description")}</p>
                <FeatureList items={strings(detail, "features")} />
                {infoBtn && (
                  <ContentLink href={PAGE_PATHS.contact ?? "/contact"} className="btn btn--primary mt-6">
                    {infoBtn}
                  </ContentLink>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
