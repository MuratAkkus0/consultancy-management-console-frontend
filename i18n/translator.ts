import type { Dictionary } from "./types";

export type Translator = {
  (key: string): string;
  raw: <T = unknown>(key: string) => T;
};

function resolvePath(dictionary: Dictionary, path: string): unknown {
  const segments = path.split(".");
  let current: unknown = dictionary;
  for (const segment of segments) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function joinPath(namespace: string | undefined, key: string): string {
  return namespace ? `${namespace}.${key}` : key;
}

function warn(message: string): void {
  if (process.env.NODE_ENV !== "production") {
    console.warn(message);
  }
}

export type CreateTranslatorOptions = {
  /**
   * Fallback dictionary consulted when a key is missing in the primary
   * dictionary. Typically the dictionary of {@link DEFAULT_LOCALE}.
   * Pass `null` (or omit) when the primary dictionary already is the default.
   */
  fallback?: Dictionary | null;
};

export function createTranslator(
  dictionary: Dictionary,
  namespace?: string,
  options: CreateTranslatorOptions = {},
): Translator {
  const fallback = options.fallback ?? null;

  const resolveWithFallback = (path: string): unknown => {
    const primary = resolvePath(dictionary, path);
    if (primary !== undefined) return primary;
    if (fallback && fallback !== dictionary) {
      return resolvePath(fallback, path);
    }
    return undefined;
  };

  const t = ((key: string): string => {
    const path = joinPath(namespace, key);
    const primary = resolvePath(dictionary, path);
    if (typeof primary === "string") return primary;

    if (primary === undefined && fallback && fallback !== dictionary) {
      const fallbackValue = resolvePath(fallback, path);
      if (typeof fallbackValue === "string") {
        warn(`[i18n] Missing translation in active locale for "${path}" — using default locale fallback.`);
        return fallbackValue;
      }
      if (fallbackValue !== undefined) {
        warn(`[i18n] Key "${path}" is not a string — use t.raw() for arrays/objects.`);
        return path;
      }
    }

    if (primary === undefined) {
      warn(`[i18n] Missing translation for key: "${path}"`);
    } else {
      warn(`[i18n] Key "${path}" is not a string — use t.raw() for arrays/objects.`);
    }
    return path;
  }) as Translator;

  t.raw = <T = unknown>(key: string): T => {
    return resolveWithFallback(joinPath(namespace, key)) as T;
  };

  return t;
}
