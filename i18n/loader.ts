import { cache } from "react";
import type { Dictionary } from "./types";
import type { Locale } from "./config";
import { SITE_NAME } from "@/lib/site-config";
import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

/**
 * The locale files are shared by every installation, so they refer to the
 * organisation through `{{siteName}}` instead of naming one.
 */
function withSiteName<T>(node: T): T {
  if (typeof node === "string") {
    return node.replaceAll("{{siteName}}", SITE_NAME) as T;
  }
  if (Array.isArray(node)) return node.map(withSiteName) as T;
  if (node !== null && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node).map(([key, child]) => [key, withSiteName(child)]),
    ) as T;
  }
  return node;
}

const DICTIONARIES: Record<Locale, Dictionary> = {
  tr: withSiteName(tr),
  en: withSiteName(en),
  de: withSiteName(de),
};

/**
 * Returns the dictionary for a locale from the bundled locale files. When
 * `sections` is provided, only those top-level keys are returned, so a page
 * ships exactly the sections it renders to the client instead of the whole
 * dictionary.
 *
 * Stays async so call sites do not change if the source ever becomes remote
 * again.
 */
export const getDictionary = cache(
  async (
    locale: Locale,
    sections?: readonly string[],
  ): Promise<Dictionary> => {
    const dictionary = DICTIONARIES[locale];
    if (!sections || sections.length === 0) return dictionary;

    return Object.fromEntries(
      sections.map((section) => [section, dictionary[section] ?? {}]),
    );
  },
);
