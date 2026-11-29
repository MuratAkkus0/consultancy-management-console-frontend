"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocale } from "./config";

/**
 * Persists the user's locale preference in an HTTP cookie. The follow-up
 * `router.refresh()` picks up the new cookie on the next render.
 *
 * Validates input against {@link isLocale} — clients cannot smuggle arbitrary
 * values into the cookie.
 */
export async function setLocaleAction(nextLocale: string): Promise<void> {
  if (!isLocale(nextLocale)) {
    throw new Error(`[i18n] Unsupported locale: ${nextLocale}`);
  }

  const cookieStore = await cookies();
  cookieStore.set({
    name: LOCALE_COOKIE,
    value: nextLocale,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
