/**
 * Everything that identifies the organisation running this installation.
 * Nothing here is known at build time of the product itself: each deployment
 * supplies its own values through the environment.
 */

const value = (input: string | undefined, fallback = ""): string =>
  input?.trim() || fallback;

// NEXT_PUBLIC_* must be read as literal property accesses, otherwise Next.js
// cannot inline them into the client bundle.
export const SITE_NAME = value(process.env.NEXT_PUBLIC_SITE_NAME, "Consultancy Console");

export const SITE_URL = value(
  process.env.NEXT_PUBLIC_SITE_URL,
  "http://localhost:3000",
).replace(/\/$/, "");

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
 * The one address every "request a demo" link on the marketing page writes
 * to (CTA buttons, header, footer). It is deploy configuration, never a
 * hard-coded address: set `NEXT_PUBLIC_ORG_EMAIL` to a mailbox that really
 * receives mail. Empty → the CTA falls back to the legal notice page.
 */
export const CONTACT_EMAIL = ORGANIZATION.email;

/** Subject line of the demo request e-mail (AKK-332 `landing-content` §2). */
export const DEMO_MAIL_SUBJECT = "Demo-Anfrage: Beratungsplattform";
