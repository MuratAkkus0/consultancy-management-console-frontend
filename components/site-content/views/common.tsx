import Link from "next/link";
import {
  Award,
  BedDouble,
  BookOpen,
  Briefcase,
  Building2,
  CircleDot,
  GraduationCap,
  Home,
  Info,
  Languages,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Tag,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { num, safeHref, str } from "@/lib/site-content/read";
import type { JsonValue } from "@/lib/site-content/types";

// Building blocks shared by the public page renderers and the admin preview.
// They render content strings as React text only (never as HTML).

// The seed content names Font Awesome classes ("fas fa-briefcase"); map the
// ones it uses onto lucide icons, with a neutral fallback for anything else.
const ICONS: Record<string, LucideIcon> = {
  "graduation-cap": GraduationCap,
  "user-graduate": GraduationCap,
  certificate: Award,
  wrench: Wrench,
  briefcase: Briefcase,
  language: Languages,
  "phone-alt": Phone,
  phone: Phone,
  envelope: Mail,
  whatsapp: MessageCircle,
  home: Home,
  bed: BedDouble,
  building: Building2,
  users: Users,
  "book-open": BookOpen,
  tags: Tag,
  "info-circle": Info,
  "map-marker-alt": MapPin,
};

export function ContentIcon({ name, className }: { name: string; className?: string }) {
  const key = /fa-([a-z0-9-]+)/.exec(name)?.[1] ?? name;
  const Icon = ICONS[key] ?? CircleDot;
  return <Icon className={className ?? "h-6 w-6"} aria-hidden="true" />;
}

export function ContentBanner({
  badge,
  title,
  subtitle,
}: {
  badge?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="page-banner bg-gradient-to-br from-primary-soft via-white to-orange-50">
      <div className="container page-banner__container">
        <div className="page-banner__content">
          {badge && (
            <div className="page-banner__badge">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{badge}</span>
            </div>
          )}
          {title && <h1 className="page-banner__title">{title}</h1>}
          {subtitle && <p className="page-banner__subtitle">{subtitle}</p>}
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({ title, subtitle }: { title?: string; subtitle?: string }) {
  if (!title && !subtitle) return null;
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      {title && <h2 className="text-3xl font-bold text-ink md:text-4xl">{title}</h2>}
      {subtitle && <p className="mt-3 text-lg text-muted">{subtitle}</p>}
    </div>
  );
}

/** A link whose href comes from content: unsafe hrefs render as plain text. */
export function ContentLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const safe = safeHref(href);
  if (!safe) return <span className={className}>{children}</span>;
  if (safe.startsWith("/")) {
    return (
      <Link href={safe} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={safe} className={className} rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function StatGrid({ items }: { items: JsonValue[] }) {
  const stats = items
    .map((item) => ({
      label: str(item, "label"),
      value: num(item, "value") ?? num(item, "target"),
      suffix: str(item, "suffix"),
    }))
    .filter((s) => s.label || s.value !== null);
  if (stats.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((s, i) => (
        <div key={i} className="flex flex-col-reverse rounded-card border border-line bg-white p-6 text-center shadow-card">
          <dt className="mt-1 text-sm text-muted">{s.label}</dt>
          <dd className="text-3xl font-extrabold text-primary">
            {s.value !== null ? s.value.toLocaleString() : ""}
            {s.suffix}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CtaBlock({
  title,
  subtitle,
  button,
  href = "/contact",
}: {
  title?: string;
  subtitle?: string;
  button?: string;
  href?: string;
}) {
  if (!title && !button) return null;
  return (
    <section className="py-16">
      <div className="container">
        <div className="rounded-card bg-primary px-6 py-12 text-center text-white md:px-12">
          {title && <h2 className="text-3xl font-bold">{title}</h2>}
          {subtitle && <p className="mx-auto mt-3 max-w-2xl text-white/80">{subtitle}</p>}
          {button && (
            <ContentLink href={href} className="btn btn--white btn--large mt-8">
              {button}
            </ContentLink>
          )}
        </div>
      </div>
    </section>
  );
}

export function FeatureList({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2">
      {items.map((feature, i) => (
        <li key={i} className="flex items-start gap-2 text-muted">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" aria-hidden="true" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  );
}

/** Message shown when the backend is unreachable or the content is missing. */
export function ContentUnavailable({ title, description }: { title: string; description: string }) {
  return (
    <section className="container" role="status">
      <div className="mx-auto max-w-2xl py-32 text-center">
        <h1 className="mb-4 text-3xl font-extrabold text-ink">{title}</h1>
        <p className="text-muted">{description}</p>
      </div>
    </section>
  );
}
