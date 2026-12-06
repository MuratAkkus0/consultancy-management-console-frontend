import { list, str } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { ContentBanner, CtaBlock, StatGrid } from "./common";

export default function SuccessStoriesView({ content }: { content: PageContent }) {
  const stories = list(content, "stories");
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.subtitle")}
      />
      <section className="py-16">
        <div className="container">
          <StatGrid items={list(content, "stats")} />
          {stories.length > 0 && (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {stories.map((story, i) => (
                <article key={i} className="flex flex-col rounded-card border border-line bg-white p-6 shadow-card">
                  {str(story, "badge") && (
                    <span className="self-start rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-dark">
                      {str(story, "badge")}
                    </span>
                  )}
                  <blockquote className="mt-4 flex-1 text-ink">{str(story, "text")}</blockquote>
                  <div className="mt-4 border-t border-line pt-4 text-sm">
                    <p className="font-bold text-ink">{str(story, "name")}</p>
                    <p className="text-muted">
                      {[str(story, "program"), str(story, "university"), str(story, "country")].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBlock title={str(content, "cta.title")} subtitle={str(content, "cta.subtitle")} button={str(content, "cta.button")} />
    </>
  );
}
