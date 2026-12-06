import { entries, list, obj, str, strings } from "@/lib/site-content/read";
import type { JsonValue, PageContent } from "@/lib/site-content/types";
import { PAGE_PATHS } from "@/lib/site-content/constants";
import { ContentIcon, ContentLink, FeatureList, SectionHeading, StatGrid } from "./common";

function Hero({ hero }: { hero: JsonValue | undefined }) {
  const titleStart = str(hero, "titleStart");
  const titleHighlight = str(hero, "titleHighlight");
  const titleEnd = str(hero, "titleEnd");
  const badges = strings(hero, "trustBadges");
  return (
    <section className="bg-gradient-to-br from-primary-soft via-white to-primary-soft pb-16 pt-32">
      <div className="container">
        <div className="max-w-3xl">
          {str(hero, "badge") && (
            <span className="inline-flex rounded-full bg-primary-light px-4 py-1.5 text-sm font-semibold text-primary-dark">
              {str(hero, "badge")}
            </span>
          )}
          <h1 className="mt-6 text-4xl font-extrabold leading-tight text-ink md:text-6xl">
            {titleStart} {titleHighlight && <span className="text-primary">{titleHighlight}</span>} {titleEnd}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted">
            {str(hero, "descriptionStart")}{" "}
            {str(hero, "descriptionEmphasis") && (
              <strong className="text-ink">{str(hero, "descriptionEmphasis")}</strong>
            )}{" "}
            {str(hero, "descriptionEnd")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {str(hero, "ctaPrimary") && (
              <ContentLink href={PAGE_PATHS.contact ?? "/contact"} className="btn btn--primary btn--large">
                {str(hero, "ctaPrimary")}
              </ContentLink>
            )}
            {str(hero, "ctaSecondary") && (
              <ContentLink
                href={PAGE_PATHS["success-stories"] ?? "/success-stories"}
                className="btn btn--outline btn--large"
              >
                {str(hero, "ctaSecondary")}
              </ContentLink>
            )}
          </div>
          {badges.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {badges.map((badge, i) => (
                <li key={i}>✓ {badge}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-12">
          <StatGrid items={list(hero, "stats")} />
        </div>
      </div>
    </section>
  );
}

function CardGrid({ items }: { items: JsonValue[] }) {
  if (items.length === 0) return null;
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, i) => (
        <article key={i} className="rounded-card border border-line bg-white p-6 shadow-card">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ContentIcon name={str(item, "icon")} />
          </div>
          <h3 className="text-lg font-bold text-ink">{str(item, "title")}</h3>
          <p className="mt-2 text-muted">{str(item, "desc")}</p>
        </article>
      ))}
    </div>
  );
}

/** onlineCourses / accommodation: item cards plus per-item details. */
function OfferingSection({ section }: { section: JsonValue | undefined }) {
  if (!section || typeof section !== "object" || Array.isArray(section)) return null;
  const details = entries(section, "details");
  return (
    <section className="py-16">
      <div className="container">
        <SectionHeading title={str(section, "title")} subtitle={str(section, "subtitle")} />
        <CardGrid items={list(section, "items")} />
        {details.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {details.map(([key, detail]) => (
              <article key={key} className="rounded-card bg-canvas p-6">
                <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
                  <ContentIcon name={str(detail, "iconClass")} className="h-5 w-5 text-primary" />
                  {str(detail, "title")}
                </h3>
                <p className="mt-2 text-muted">{str(detail, "description")}</p>
                {list(detail, "levels").length > 0 && (
                  <dl className="mt-4 space-y-2">
                    {list(detail, "levels").map((level, i) => (
                      <div key={i} className="flex gap-3">
                        <dt className="w-12 shrink-0 font-semibold text-primary">{str(level, "level")}</dt>
                        <dd className="text-muted">{str(level, "desc")}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <FeatureList items={strings(detail, "features")} />
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function HomeView({ content }: { content: PageContent }) {
  const services = content.services;
  const comments = list(content, "comments.items");
  const steps = list(content, "howToWork.steps");
  return (
    <>
      <Hero hero={content.hero} />

      {obj(content, "services") && (
        <section className="py-16">
          <div className="container">
            <SectionHeading title={str(services, "title")} subtitle={str(services, "subtitle")} />
            <CardGrid items={list(services, "items")} />
            {str(services, "viewAllLabel") && (
              <div className="mt-8 text-center">
                <ContentLink href={PAGE_PATHS.services ?? "/services"} className="btn btn--outline">
                  {str(services, "viewAllLabel")}
                </ContentLink>
              </div>
            )}
          </div>
        </section>
      )}

      <OfferingSection section={content.onlineCourses} />
      <OfferingSection section={content.accommodation} />

      {list(content, "statistics.items").length > 0 && (
        <section className="py-12">
          <div className="container">
            <StatGrid items={list(content, "statistics.items")} />
          </div>
        </section>
      )}

      {steps.length > 0 && (
        <section className="bg-canvas py-16">
          <div className="container">
            <SectionHeading title={str(content, "howToWork.title")} subtitle={str(content, "howToWork.subtitle")} />
            <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li key={i} className="rounded-card bg-white p-6 shadow-card">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 font-bold text-ink">{str(step, "title")}</h3>
                  <p className="mt-2 text-muted">{str(step, "desc")}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {comments.length > 0 && (
        <section className="py-16">
          <div className="container">
            <SectionHeading title={str(content, "comments.title")} />
            <div className="grid gap-6 md:grid-cols-2">
              {comments.map((comment, i) => (
                <figure key={i} className="rounded-card border border-line bg-white p-6 shadow-card">
                  <div className="text-amber-600" aria-hidden="true">{str(comment, "stars")}</div>
                  <blockquote className="mt-3 text-ink">{str(comment, "text")}</blockquote>
                  <figcaption className="mt-3 text-sm text-muted">{str(comment, "author")}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
