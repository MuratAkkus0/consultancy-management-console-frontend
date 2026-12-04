import type { ReactNode } from "react";
import { list, paragraphs, str } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { ContentBanner } from "./common";

// impressum / datenschutz / agb: `{ header, sections: [{ title, content }] }`.
// `content` is plain text: lines starting with "- " become a list, the rest
// paragraphs. Email addresses become mailto links; other content stays plain text.

function renderInline(text: string): ReactNode[] {
  return text.split(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi).map((part, i) =>
    /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(part) ? (
      <a key={i} href={`mailto:${part}`} className="underline underline-offset-2">{part}</a>
    ) : part,
  );
}

function renderText(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let items: string[] = [];
  const flush = () => {
    if (!items.length) return;
    nodes.push(
      <ul key={`ul-${nodes.length}`} className="mb-4 list-disc space-y-1 pl-6 text-muted">
        {items.map((item, k) => (
          <li key={k} className="leading-relaxed">
            {renderInline(item)}
          </li>
        ))}
      </ul>,
    );
    items = [];
  };
  for (const line of paragraphs(text)) {
    if (line.startsWith("- ")) {
      items.push(line.slice(2));
    } else {
      flush();
      nodes.push(
        <p key={`p-${nodes.length}`} className="mb-3 leading-relaxed text-muted">
          {renderInline(line)}
        </p>,
      );
    }
  }
  flush();
  return nodes;
}

export default function LegalView({ content }: { content: PageContent }) {
  const sections = list(content, "sections");
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.subtitle")}
      />
      <section className="py-16 md:py-24">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            {sections.map((section, i) => (
              <article key={i} className={i > 0 ? "mt-12 border-t border-line pt-10" : ""}>
                <div className="flex items-start gap-4">
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white sm:flex">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {str(section, "title") && (
                      <h2 className="mb-4 text-xl font-bold text-ink md:text-2xl">{str(section, "title")}</h2>
                    )}
                    {renderText(str(section, "content"))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
