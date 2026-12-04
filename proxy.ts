import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "./i18n/config";
import { MARKETING_LANG_PARAM, decideProxyLocale } from "./i18n/marketing-locale";

/**
 * Detects a first-time visitor's preferred locale from the `Accept-Language`
 * header and persists it in the {@link LOCALE_COOKIE} cookie so subsequent
 * server renders pick the right dictionary on the very first request.
 *
 * No-op when the cookie is already present — the user's explicit choice from
 * the language switcher always wins over header heuristics. The marketing page
 * at `/` additionally accepts `?lang=de|en|tr` (its hreflang URLs) and falls
 * back to German instead of the product default; see `decideProxyLocale`.
 */
export function proxy(request: NextRequest): NextResponse {
  const locale = decideProxyLocale({
    pathname: request.nextUrl.pathname,
    cookieLocale: request.cookies.get(LOCALE_COOKIE)?.value,
    langParam: request.nextUrl.searchParams.get(MARKETING_LANG_PARAM),
    acceptLanguage: request.headers.get("accept-language"),
  });

  if (!locale) {
    return NextResponse.next();
  }

  // Forward the cookie to this very render too, so the first response is
  // already in the chosen language.
  request.cookies.set(LOCALE_COOKIE, locale);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set({
    name: LOCALE_COOKIE,
    value: locale,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export const config = {
  /**
   * Run on every request *except* Next.js internals, static assets, and the
   * favicon. Keeping the matcher narrow avoids unnecessary cookie writes on
   * `_next/static/*` and image asset requests.
   */
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
