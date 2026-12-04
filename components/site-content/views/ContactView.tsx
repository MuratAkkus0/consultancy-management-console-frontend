import { list, str, strings } from "@/lib/site-content/read";
import type { PageContent } from "@/lib/site-content/types";
import { ContentBanner, ContentIcon, SectionHeading } from "./common";
import ContactForm from "./ContactForm";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The first e-mail address listed on a contact card, if any. */
export function contactEmail(content: PageContent): string {
  for (const card of list(content, "cards")) {
    const found = strings(card, "details").find((d) => EMAIL.test(d.trim()));
    if (found) return found.trim();
  }
  return "";
}

export default function ContactView({ content }: { content: PageContent }) {
  const cards = list(content, "cards");
  const hours = list(content, "info.hours.items");
  const faq = list(content, "faq.items");
  const email = contactEmail(content);
  return (
    <>
      <ContentBanner
        badge={str(content, "header.badge")}
        title={str(content, "header.title")}
        subtitle={str(content, "header.subtitle")}
      />

      {cards.length > 0 && (
        <section className="py-16">
          <div className="container grid gap-6 md:grid-cols-3">
            {cards.map((card, i) => (
              <article key={i} className="rounded-card border border-line bg-white p-6 text-center shadow-card">
                <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <ContentIcon name={str(card, "icon")} />
                </div>
                <h2 className="font-bold text-ink">{str(card, "title")}</h2>
                {strings(card, "details").map((detail, k) => (
                  <p key={k} className="mt-1 text-muted">{detail}</p>
                ))}
                {str(card, "badge") && <p className="mt-3 text-xs font-medium text-orange-600">{str(card, "badge")}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="pb-16">
        <div className="container grid gap-8 lg:grid-cols-[2fr_1fr]">
          {email ? <ContactForm form={content.form} to={email} /> : <div />}
          <aside className="space-y-6 rounded-card bg-canvas p-6">
            {str(content, "info.title") && <h2 className="text-xl font-bold text-ink">{str(content, "info.title")}</h2>}
            {(str(content, "info.office.addressLine1") || str(content, "info.office.addressLine2")) && (
              <div>
                <h3 className="font-semibold text-ink">{str(content, "info.office.title")}</h3>
                <p className="text-muted">{str(content, "info.office.addressLine1")}</p>
                <p className="text-muted">{str(content, "info.office.addressLine2")}</p>
              </div>
            )}
            {hours.length > 0 && (
              <div>
                <h3 className="font-semibold text-ink">{str(content, "info.hours.title")}</h3>
                <dl className="mt-1 space-y-1">
                  {hours.map((row, i) => (
                    <div key={i} className="flex justify-between gap-4 text-muted">
                      <dt>{str(row, "day")}</dt>
                      <dd>{str(row, "value")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </aside>
        </div>
      </section>

      {faq.length > 0 && (
        <section className="bg-canvas py-16">
          <div className="container max-w-3xl">
            <SectionHeading title={str(content, "faq.title")} />
            <div className="space-y-3">
              {faq.map((item, i) => (
                <details key={i} className="rounded-xl bg-white p-5 shadow-card">
                  <summary className="cursor-pointer font-semibold text-ink">{str(item, "question")}</summary>
                  <p className="mt-3 text-muted">{str(item, "answer")}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
