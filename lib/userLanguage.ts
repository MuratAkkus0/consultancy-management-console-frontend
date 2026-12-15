import { updateMe } from "@/lib/api/me";
import type { Locale } from "@/i18n/config";

/**
 * Saves the chosen language on the signed-in user. Best effort: a visitor who
 * is not signed in (401) or a network error must not break the language
 * switch, which already works through the cookie.
 */
export async function saveUserLanguage(locale: Locale): Promise<boolean> {
  try {
    await updateMe({ user: { preferredLanguage: locale } });
    return true;
  } catch {
    return false;
  }
}
