import { LEGAL_CONTACT_EMAIL, PUBLIC_SITE_URL, SITE_NAME } from "@/lib/site-config";

// The backend still holds the template content (old brand, example mailboxes).
// The public site must show the configured brand and legal mailbox (AKK-776),
// so every string of a public page passes through here before it is rendered.

const OLD_BRAND = /EduDan[ıi]şman|EduDanisman|Consultancy Console/g;
const OLD_MAILBOX = /[\w.+-]+@edudanisman\.com/gi;
const OLD_DOMAIN = /edudanisman\.com/gi;
const EXAMPLE_PLACEHOLDER = /ornek@email\.com/gi;

export function scrubText(text: string): string {
  return text
    .replace(OLD_MAILBOX, LEGAL_CONTACT_EMAIL)
    .replace(OLD_DOMAIN, new URL(PUBLIC_SITE_URL).host)
    .replace(EXAMPLE_PLACEHOLDER, "name@example.com")
    .replace(OLD_BRAND, SITE_NAME);
}

export function scrubBrand<T>(value: T): T {
  if (typeof value === "string") return scrubText(value) as T;
  if (Array.isArray(value)) return value.map(scrubBrand) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, scrubBrand(v)]),
    ) as T;
  }
  return value;
}
