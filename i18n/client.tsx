"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocale,
  type Locale,
} from "./config";
import type { Dictionary } from "./types";
import { createTranslator, type Translator } from "./translator";
import { setLocaleAction } from "./actions";
import { saveUserLanguage } from "@/lib/userLanguage";

type LocaleContextValue = {
  locale: Locale;
  dictionary: Dictionary;
  fallbackDictionary: Dictionary | null;
  setLocale: (locale: Locale) => void;
  isPending: boolean;
  supportedLocales: readonly Locale[];
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

type LocaleProviderProps = {
  locale: Locale;
  dictionary: Dictionary;
  /**
   * Dictionary used to back-fill missing keys (typically the dictionary of
   * {@link DEFAULT_LOCALE}). Omitted when the active locale already is the
   * default — the server passes `null` in that case to avoid duplicate
   * payloads in the client bundle.
   */
  fallbackDictionary: Dictionary | null;
  children: ReactNode;
};

export function LocaleProvider({
  locale,
  dictionary,
  fallbackDictionary,
  children,
}: LocaleProviderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const setLocale = useCallback(
    (next: Locale) => {
      startTransition(async () => {
        await setLocaleAction(next);
        // Remember the choice on the account too (no-op when signed out).
        await saveUserLanguage(next);
        router.refresh();
      });
    },
    [router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dictionary,
      fallbackDictionary,
      setLocale,
      isPending,
      supportedLocales: SUPPORTED_LOCALES,
    }),
    [locale, dictionary, fallbackDictionary, setLocale, isPending],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

function useLocaleContext(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useTranslations must be used inside <LocaleProvider>");
  }
  return ctx;
}

export function useTranslations(namespace?: string): Translator {
  const { dictionary, fallbackDictionary } = useLocaleContext();
  return useMemo(
    () =>
      createTranslator(dictionary, namespace, {
        fallback: fallbackDictionary,
      }),
    [dictionary, fallbackDictionary, namespace],
  );
}

export function useLocale(): {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  isPending: boolean;
  supportedLocales: readonly Locale[];
} {
  const { locale, setLocale, isPending, supportedLocales } = useLocaleContext();
  return { locale, setLocale, isPending, supportedLocales };
}

/**
 * Merges additional dictionary sections (fetched per page/route-group by a
 * server parent) into the active context so client components below can
 * translate with the page's namespaces. The same sections are merged into the
 * fallback dictionary so missing keys still degrade to the default locale.
 */
export function LocaleSectionsProvider({
  sections,
  fallbackSections,
  children,
}: {
  sections: Dictionary;
  fallbackSections?: Dictionary | null;
  children: ReactNode;
}) {
  const ctx = useLocaleContext();

  const value = useMemo<LocaleContextValue>(() => {
    const mergedFallback =
      ctx.fallbackDictionary === null && !fallbackSections
        ? null
        : {
            ...(ctx.fallbackDictionary ?? {}),
            ...(fallbackSections ?? {}),
          };
    return {
      ...ctx,
      dictionary: { ...ctx.dictionary, ...sections },
      fallbackDictionary: mergedFallback,
    };
  }, [ctx, sections, fallbackSections]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export { isLocale, DEFAULT_LOCALE };
