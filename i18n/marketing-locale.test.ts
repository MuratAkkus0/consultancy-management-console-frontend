import { DEFAULT_LOCALE } from "./config";
import {
  MARKETING_DEFAULT_LOCALE,
  decideProxyLocale,
  isMarketingPath,
} from "./marketing-locale";
import { pickLocaleFromAcceptLanguage } from "./negotiate";

const base = { cookieLocale: undefined, langParam: null, acceptLanguage: null };

describe("marketing locale fallback", () => {
  it("keeps the product default at tr and uses de for the marketing page", () => {
    expect(DEFAULT_LOCALE).toBe("tr");
    expect(MARKETING_DEFAULT_LOCALE).toBe("de");
  });

  it("only treats / as the marketing page", () => {
    expect(isMarketingPath("/")).toBe(true);
    expect(isMarketingPath("/dashboard")).toBe(false);
    expect(isMarketingPath("/auth/login")).toBe(false);
    expect(isMarketingPath("/impressum")).toBe(false);
  });

  it("falls back to de on / when there is no cookie and no Accept-Language match", () => {
    expect(decideProxyLocale({ ...base, pathname: "/" })).toBe("de");
    expect(decideProxyLocale({ ...base, pathname: "/", acceptLanguage: "fr-FR,fr;q=0.9" })).toBe("de");
    expect(decideProxyLocale({ ...base, pathname: "/", acceptLanguage: "*" })).toBe("de");
  });

  it("keeps the tr fallback on every other route", () => {
    for (const pathname of ["/dashboard", "/auth/login", "/onboarding/contract", "/impressum"]) {
      expect(decideProxyLocale({ ...base, pathname })).toBe("tr");
      expect(decideProxyLocale({ ...base, pathname, acceptLanguage: "fr" })).toBe("tr");
    }
  });

  it("still honours a supported Accept-Language on the marketing page", () => {
    expect(decideProxyLocale({ ...base, pathname: "/", acceptLanguage: "tr-TR,tr;q=0.9" })).toBe("tr");
    expect(decideProxyLocale({ ...base, pathname: "/", acceptLanguage: "en-GB,en;q=0.8" })).toBe("en");
  });

  it("never overrides an existing locale cookie", () => {
    for (const pathname of ["/", "/dashboard"]) {
      expect(decideProxyLocale({ ...base, pathname, cookieLocale: "tr", acceptLanguage: "de" })).toBeNull();
      expect(decideProxyLocale({ ...base, pathname, cookieLocale: "en" })).toBeNull();
    }
  });

  it("stores an explicit ?lang= on / only, and only when it is supported", () => {
    expect(decideProxyLocale({ ...base, pathname: "/", langParam: "en", cookieLocale: "tr" })).toBe("en");
    expect(decideProxyLocale({ ...base, pathname: "/", langParam: "tr" })).toBe("tr");
    expect(decideProxyLocale({ ...base, pathname: "/", langParam: "de", cookieLocale: "de" })).toBeNull();
    expect(decideProxyLocale({ ...base, pathname: "/", langParam: "fr", cookieLocale: "tr" })).toBeNull();
    expect(decideProxyLocale({ ...base, pathname: "/dashboard", langParam: "en", cookieLocale: "tr" })).toBeNull();
  });
});

describe("pickLocaleFromAcceptLanguage fallback", () => {
  it("defaults to DEFAULT_LOCALE and accepts a caller fallback", () => {
    expect(pickLocaleFromAcceptLanguage(null)).toBe(DEFAULT_LOCALE);
    expect(pickLocaleFromAcceptLanguage("fr")).toBe(DEFAULT_LOCALE);
    expect(pickLocaleFromAcceptLanguage(null, "de")).toBe("de");
    expect(pickLocaleFromAcceptLanguage("fr", "de")).toBe("de");
    expect(pickLocaleFromAcceptLanguage("en-US", "de")).toBe("en");
  });
});
