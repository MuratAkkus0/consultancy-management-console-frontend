import type { JsonValue } from "./types";

// Safe readers for page `content` JSON. The backend does not check the inner
// shape of `content`, so renderers must cope with missing or wrongly typed
// fields instead of crashing.

type Node = JsonValue | undefined;

function at(node: Node, path: string): Node {
  let current: Node = node;
  for (const segment of path.split(".")) {
    if (current === null || current === undefined || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as Record<string, JsonValue>)[segment];
  }
  return current;
}

/** A string at `path`, or "" (numbers are stringified). */
export function str(node: Node, path: string): string {
  const value = at(node, path);
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

export function num(node: Node, path: string): number | null {
  const value = at(node, path);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

export function list(node: Node, path: string): JsonValue[] {
  const value = at(node, path);
  return Array.isArray(value) ? value : [];
}

export function strings(node: Node, path: string): string[] {
  return list(node, path).filter((v): v is string => typeof v === "string" && v.trim() !== "");
}

export function obj(node: Node, path: string): Record<string, JsonValue> | null {
  const value = at(node, path);
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, JsonValue>)
    : null;
}

/** Entries of an object-valued field, e.g. `details: { bachelor: {...} }`. */
export function entries(node: Node, path: string): [string, JsonValue][] {
  const value = obj(node, path);
  return value ? Object.entries(value) : [];
}

/** Splits plain text on newlines into non-empty paragraphs. */
export function paragraphs(text: string): string[] {
  return text
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * A plain e-mail address. Strict on purpose: it is placed unencoded in a
 * `mailto:` URL, so it may not contain `?`, `&`, `#`, `%`-escapes or spaces.
 */
export const EMAIL_PATTERN = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

// Backslashes and control characters (tab, newline, …): browsers drop or
// rewrite them, so "/\evil.example" or "/<TAB>/evil.example" becomes the
// off-site "//evil.example".
const AMBIGUOUS_PATH_CHARS = /[\\\u0000-\u001f\u007f]/;
const SAME_SITE_BASE = "https://same-site.invalid";

/**
 * Only same-site paths, http(s), mailto and tel are allowed as hrefs from
 * content; everything else (javascript:, data:, …) becomes null. A path
 * counts as same-site only if it resolves to this origin.
 */
export function safeHref(href: string): string | null {
  const value = href.trim();
  if (!value) return null;
  if (value.startsWith("/") || value.startsWith("#")) {
    if (AMBIGUOUS_PATH_CHARS.test(value)) return null;
    try {
      return new URL(value, SAME_SITE_BASE).origin === SAME_SITE_BASE ? value : null;
    } catch {
      return null;
    }
  }
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}
