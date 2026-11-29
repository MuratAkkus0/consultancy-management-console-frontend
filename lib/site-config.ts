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
