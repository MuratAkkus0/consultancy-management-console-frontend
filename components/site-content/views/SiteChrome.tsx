import { list, str } from "@/lib/site-content/read";
import type { JsonValue, PageContent } from "@/lib/site-content/types";
import { PAGE_PATHS } from "@/lib/site-content/constants";
import { ContentLink } from "./common";

// Header navigation and footer driven by the `header` / `footer` pages.

export interface NavLink {
  href: string;
  label: string;
}

/**
 * `/` is the only home page (AKK-369). Stored header/footer content may still
 * link the retired CMS home path; point it at `/` instead of a redirect hop.
 */
export function mapHref(href: string): string {
  return /^\/home\/?(?=$|[?#])/.test(href) ? `/${href.replace(/^\/home\/?/, "")}` : href;
}

export function navLinksFrom(content: PageContent | null, path = "navLinks"): NavLink[] {
  if (!content) return [];
  return list(content, path)
    .map((link: JsonValue) => ({ href: mapHref(str(link, "href")), label: str(link, "label") }))
    .filter((link) => link.href && link.label);
}

export function SiteNav({ links }: { links: NavLink[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
      {links.map((link) => (
        <ContentLink key={`${link.href}-${link.label}`} href={link.href} className="text-sm font-medium text-gray-600 hover:text-gray-900">
          {link.label}
        </ContentLink>
      ))}
    </nav>
  );
}

/** The CMS footer block (CTA, quick links). Legal links stay in PublicFooter. */
export function SiteFooterContent({ content }: { content: PageContent }) {
  const quickLinks = navLinksFrom(content, "quickLinks");
  return (
    <div className="container grid gap-8 py-10 md:grid-cols-3">
      <div>
        <p className="text-lg font-bold text-ink">{str(content, "brand")}</p>
        {str(content, "tagline") && <p className="mt-2 text-sm text-muted">{str(content, "tagline")}</p>}
      </div>
      {quickLinks.length > 0 && (
        <div>
          <p className="font-semibold text-ink">{str(content, "quickLinksTitle")}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {quickLinks.map((link) => (
              <li key={`${link.href}-${link.label}`}>
                <ContentLink href={link.href} className="text-muted hover:text-ink">
                  {link.label}
                </ContentLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(str(content, "cta.title") || str(content, "cta.description")) && (
        <div className="rounded-card bg-primary p-6 text-white">
          {str(content, "cta.badge") && <p className="text-xs font-semibold uppercase tracking-wide text-white/70">{str(content, "cta.badge")}</p>}
          <p className="mt-1 text-lg font-bold">{str(content, "cta.title")}</p>
          <p className="mt-2 text-sm text-white/80">{str(content, "cta.description")}</p>
          {str(content, "cta.primaryBtnText") && (
            <ContentLink href={PAGE_PATHS.contact ?? "/contact"} className="btn btn--white mt-4">
              {str(content, "cta.primaryBtnText")}
            </ContentLink>
          )}
        </div>
      )}
    </div>
  );
}
