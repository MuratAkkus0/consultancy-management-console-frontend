"use client";

import { useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocaleAction } from "@/i18n/actions";
import { useLocale } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { landingPath } from "@/lib/landing";

/**
 * Language switch for the marketing page. The app-wide `setLocale` only
 * refreshes the current URL, but on the hreflang URLs (`/?lang=en`) the proxy
 * would read `?lang=` again and restore the old language. So this stores the
 * choice and then moves to the landing URL of the new language (`/` for
 * German, `/?lang=xx` otherwise), or refreshes if the visitor is already there.
 */
export function useLandingLocaleSwitch(): {
  locale: Locale;
  switchLocale: (next: Locale) => void;
  isPending: boolean;
} {
  const router = useRouter();
  const { locale } = useLocale();
  const [isPending, startTransition] = useTransition();

  const switchLocale = useCallback(
    (next: Locale) => {
      startTransition(async () => {
        await setLocaleAction(next);
        const target = landingPath(next);
        const current = `${window.location.pathname}${window.location.search}`;
        if (current === target) {
          router.refresh();
        } else {
          router.replace(target, { scroll: false });
        }
      });
    },
    [router],
  );

  return { locale, switchLocale, isPending };
}
