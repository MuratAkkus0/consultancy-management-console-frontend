import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocale,
  type Locale,
} from "./config";

type ParsedLanguageTag = {
  tag: string;
  quality: number;
};

/**
 * Parses an HTTP `Accept-Language` header value into language tags ordered by
 * descending quality. Implementation follows RFC 7231 §5.3.5 closely enough
 * for production locale negotiation without pulling in a dependency.
 *
 * Examples of accepted input:
 *  - "tr-TR,tr;q=0.9,en;q=0.8"
 *  - "en-US,en;q=0.5"
 *  - "*" (returns empty array — caller should fall back to DEFAULT_LOCALE)
 */
function parseAcceptLanguage(header: string): ParsedLanguageTag[] {
  const result: ParsedLanguageTag[] = [];
  for (const rawPart of header.split(",")) {
    const part = rawPart.trim();
    if (!part || part === "*") continue;

    const [rawTag, ...params] = part.split(";").map((s) => s.trim());
    if (!rawTag) continue;

    let quality = 1;
    for (const param of params) {
      const [key, value] = param.split("=").map((s) => s.trim());
      if (key === "q" && value) {
        const parsed = Number.parseFloat(value);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
          quality = parsed;
        }
      }
    }

    if (quality > 0) {
      result.push({ tag: rawTag.toLowerCase(), quality });
    }
  }

  // Stable sort by quality desc — preserves header order for equal q-values.
  return result.sort((a, b) => b.quality - a.quality);
}

/**
 * Picks the best matching supported locale for an HTTP `Accept-Language`
 * header. Falls back to `fallback` ({@link DEFAULT_LOCALE} unless the caller
 * passes another one, e.g. the marketing page) when no match is found.
 *
 * Matching strategy:
 *  1. Exact tag match (`tr-tr` vs `tr-tr`) — not applicable today but
 *     cost-free to support.
 *  2. Primary subtag match (`tr-tr` → `tr`).
 */
export function pickLocaleFromAcceptLanguage(
  header: string | null | undefined,
  fallback: Locale = DEFAULT_LOCALE,
): Locale {
  if (!header) return fallback;

  const supportedLower = SUPPORTED_LOCALES.map((l) => l.toLowerCase());
  const parsed = parseAcceptLanguage(header);

  for (const { tag } of parsed) {
    const exactIndex = supportedLower.indexOf(tag);
    if (exactIndex !== -1) {
      const candidate = SUPPORTED_LOCALES[exactIndex];
      if (isLocale(candidate)) return candidate;
    }

    const primary = tag.split("-")[0];
    if (primary && primary !== tag) {
      const primaryIndex = supportedLower.indexOf(primary);
      if (primaryIndex !== -1) {
        const candidate = SUPPORTED_LOCALES[primaryIndex];
        if (isLocale(candidate)) return candidate;
      }
    }
  }

  return fallback;
}
