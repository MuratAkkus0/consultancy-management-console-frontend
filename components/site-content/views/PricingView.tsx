import { obj, str, strings } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { PAGE_PATHS } from "@/lib/site-content/constants";
import { ContentBanner, ContentLink, FeatureList } from "./common";

const PLANS = ["basic", "standard", "premium"] as const;

export default function PricingView({ content }: { content: PageContent }) {
  const plans = PLANS.map((key) => ({ key, plan: obj(content, key) })).filter((p) => p.plan);
  return (
    <>
      <ContentBanner badge={str(content, "badge")} title={str(content, "title")} subtitle={str(content, "subtitle")} />
      <section className="py-16">
        <div className="container grid gap-6 lg:grid-cols-3">
          {plans.map(({ key, plan }) => {
            const featured = key === "standard";
            return (
              <article
                key={key}
                className={`relative flex flex-col rounded-card border bg-white p-8 shadow-card ${
                  featured ? "border-orange-400 ring-2 ring-orange-200" : "border-line"
                }`}
              >
                {str(plan, "badge") && (
                  <span className="absolute -top-3 left-8 rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white">
                    {str(plan, "badge")}
                  </span>
                )}
                <h2 className="text-xl font-bold text-ink">{str(plan, "name")}</h2>
                <p className="mt-2 text-muted">{str(plan, "description")}</p>
                <p className="mt-6">
                  <span className="text-4xl font-extrabold text-primary">{str(plan, "price")}</span>{" "}
                  <span className="text-muted">{str(plan, "period")}</span>
                </p>
                <div className="flex-1">
                  <FeatureList items={strings(plan, "features")} />
                </div>
                {str(plan, "button") && (
                  <ContentLink
                    href={PAGE_PATHS.contact ?? "/contact"}
                    className={`btn mt-8 justify-center ${featured ? "btn--primary" : "btn--outline"}`}
                  >
                    {str(plan, "button")}
                  </ContentLink>
                )}
              </article>
            );
          })}
        </div>
        {str(content, "footer") && (
          <p className="container mt-10 text-center text-sm text-muted">{str(content, "footer")}</p>
        )}
      </section>
    </>
  );
}
