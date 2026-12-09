/**
 * Everything that identifies the organisation running this installation.
 * Nothing here is known at build time of the product itself: each deployment
 * supplies its own values through the environment.
 */

const value = (input: string | undefined, fallback = ""): string =>
  input?.trim() || fallback;

// NEXT_PUBLIC_* must be read as literal property accesses, otherwise Next.js
// cannot inline them into the client bundle.
export const SITE_NAME = value(process.env.NEXT_PUBLIC_SITE_NAME, "Akkus Studio");

export const SITE_URL = value(
  process.env.NEXT_PUBLIC_SITE_URL,
  "http://localhost:3000",
).replace(/\/$/, "");

/**
 * Public URL of the marketing site, when it is served from a different host
 * than the app. Unset → {@link SITE_URL}, so local and staging behave as before.
 */
export function resolvePublicSiteUrl(
  input: string | undefined,
  siteUrl: string,
): string {
  return value(input, siteUrl).replace(/\/+$/, "");
}

/**
 * Base URL for everything search engines see on the public pages: canonical,
 * og:url, metadataBase, hreflang, sitemap.xml and the robots.txt `Sitemap:`
 * line (AKK-439 item 1). Production: https://akkusstudio.com.
 *
 * Never use it for auth or API calls: those stay on `NEXT_PUBLIC_SITE_URL`
 * (`lib/auth-client.ts`, `lib/api/client.ts`), which is the app host.
 */
export const PUBLIC_SITE_URL = resolvePublicSiteUrl(
  process.env.NEXT_PUBLIC_PUBLIC_SITE_URL,
  SITE_URL,
);

/**
 * Whether `/` renders the marketing landing page (default) or redirects to
 * the dashboard. Read through `isLandingEnabled` in `lib/landing.ts`.
 */
export const MARKETING_LANDING_FLAG = process.env.NEXT_PUBLIC_MARKETING_LANDING;

export const ORGANIZATION = {
  name: value(process.env.NEXT_PUBLIC_ORG_NAME, SITE_NAME),
  address: value(process.env.NEXT_PUBLIC_ORG_ADDRESS),
  representative: value(process.env.NEXT_PUBLIC_ORG_REPRESENTATIVE),
  jurisdiction: value(process.env.NEXT_PUBLIC_ORG_JURISDICTION),
  email: value(process.env.NEXT_PUBLIC_ORG_EMAIL),
  phone: value(process.env.NEXT_PUBLIC_ORG_PHONE),
  taxNumber: value(process.env.NEXT_PUBLIC_ORG_TAX_NUMBER),
  bankName: value(process.env.NEXT_PUBLIC_ORG_BANK_NAME),
  accountHolder: value(process.env.NEXT_PUBLIC_ORG_ACCOUNT_HOLDER),
  iban: value(process.env.NEXT_PUBLIC_ORG_IBAN),
  bic: value(process.env.NEXT_PUBLIC_ORG_BIC),
} as const;

/**
 * Privacy notice of the organisation running this installation (the
 * controller), linked from the intake acknowledgement (AKK-541). Deliberately
 * no fallback to this installation's own `/datenschutz` page: that page names
 * the platform operator, not the consultancy. The deploy workflow refuses to
 * build without an `https://` value.
 */
export const ORG_PRIVACY_URL = value(process.env.NEXT_PUBLIC_ORG_PRIVACY_URL);

/**
 * The one address every "request a demo" link on the marketing page writes
 * to (CTA buttons, header, footer). It is deploy configuration, never a
 * hard-coded address: set `NEXT_PUBLIC_ORG_EMAIL` to a mailbox that really
 * receives mail. Empty → the CTA falls back to the legal notice page.
 */
export const CONTACT_EMAIL = ORGANIZATION.email;

/** Subject line of the demo request e-mail (AKK-332 `landing-content` §2). */
export const DEMO_MAIL_SUBJECT = "Demo-Anfrage: Beratungsplattform";

/**
 * Contact address shown in the Impressum and Datenschutz texts (`{{contactEmail}}`
 * in the locale files). Set `NEXT_PUBLIC_LEGAL_EMAIL` (e.g. to the role inbox)
 * to change it without a code change; otherwise the organisation e-mail, then
 * the address that was already published on the live legal pages.
 */
export const LEGAL_CONTACT_EMAIL = value(
  process.env.NEXT_PUBLIC_LEGAL_EMAIL,
  ORGANIZATION.email || "murat.akkus@mail.akkusstudio.com",
);

/** Absolute URL of the contact page, shown in the Impressum (`{{contactUrl}}`). */
export const LEGAL_CONTACT_URL = `${PUBLIC_SITE_URL}/contact`;
