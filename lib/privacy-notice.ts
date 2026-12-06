import type { Locale } from "@/i18n/config";
import { ORG_PRIVACY_URL } from "@/lib/site-config";

/**
 * Version of the intake acknowledgement text (`onboarding.fields.privacyNoticeAck`,
 * AKK-541). The backend only accepts versions on its allowlist
 * (`PRIVACY_NOTICE_VERSIONS` in the backend's `privacy-notice.ts`), so change
 * both together whenever the wording changes.
 */
export const PRIVACY_NOTICE_VERSION = "2026-12-06";

export interface PrivacyNoticeAck {
  version: string;
  locale: Locale;
  url: string;
}

/** What the student saw when ticking the box: sent with the intake. */
export function buildPrivacyNoticeAck(locale: Locale): PrivacyNoticeAck {
  return { version: PRIVACY_NOTICE_VERSION, locale, url: ORG_PRIVACY_URL };
}

export type AckTextPart =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string };

/**
 * Splits an acknowledgement template such as
 * `"I have read the <link>privacy notice</link> of {org}."` into text and link
 * parts and fills in `{org}`. Plain string handling only: the template is a
 * translation string, never HTML.
 */
export function parseAckText(template: string, org: string): AckTextPart[] {
  const filled = template.split("{org}").join(org);
  const match = /<link>(.*?)<\/link>/.exec(filled);
  if (!match) return [{ kind: "text", text: filled }];
  const before = filled.slice(0, match.index);
  const after = filled.slice(match.index + match[0].length);
  return [
    ...(before ? [{ kind: "text" as const, text: before }] : []),
    { kind: "link", text: match[1] ?? "" },
    ...(after ? [{ kind: "text" as const, text: after }] : []),
  ];
}
