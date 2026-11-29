import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "./i18n/config";
import { pickLocaleFromAcceptLanguage } from "./i18n/negotiate";

/**
 * Detects a first-time visitor's preferred locale from the `Accept-Language`
 * header and persists it in the {@link LOCALE_COOKIE} cookie so subsequent
 * server renders pick the right dictionary on the very first request.
 *
 * No-op when the cookie is already present — the user's explicit choice from
 * the footer language switcher always wins over header heuristics.
 */
export function proxy(request: NextRequest): NextResponse {
  if (request.cookies.has(LOCALE_COOKIE)) {
    return NextResponse.next();
  }

  const detected = pickLocaleFromAcceptLanguage(
    request.headers.get("accept-language"),
  );

  const response = NextResponse.next();
  response.cookies.set({
    name: LOCALE_COOKIE,
    value: detected,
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
