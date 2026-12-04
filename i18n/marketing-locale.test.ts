import { DEFAULT_LOCALE } from "./config";
import {
  MARKETING_DEFAULT_LOCALE,
  GERMAN_FALLBACK_PATHS,
  decideProxyLocale,
  isMarketingPath,
  usesMarketingDefault,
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
    for (const pathname of ["/dashboard", "/auth/login", "/auth/register", "/onboarding/contract", "/agb"]) {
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

describe("German fallback on the legal pages (AKK-439 item 2)", () => {
  const legal = ["/impressum", "/datenschutz"];

  it("covers exactly /, /impressum and /datenschutz", () => {
    expect([...GERMAN_FALLBACK_PATHS].sort()).toEqual(["/", "/datenschutz", "/impressum"]);
    for (const pathname of ["/", ...legal, "/impressum/", "/datenschutz/"]) {
      expect(usesMarketingDefault(pathname)).toBe(true);
    }
    for (const pathname of ["/dashboard", "/auth/login", "/agb", "/impressum-x", "/blog"]) {
      expect(usesMarketingDefault(pathname)).toBe(false);
    }
  });

  it("falls back to de with no cookie and no / unsupported Accept-Language", () => {
    for (const pathname of ["/", ...legal]) {
      expect(decideProxyLocale({ ...base, pathname })).toBe("de");
      expect(decideProxyLocale({ ...base, pathname, acceptLanguage: "fr-FR,fr;q=0.9" })).toBe("de");
    }
  });

  it("lets a supported Accept-Language win on the first visit", () => {
    for (const pathname of legal) {
      expect(decideProxyLocale({ ...base, pathname, acceptLanguage: "en-US,en;q=0.9" })).toBe("en");
      expect(decideProxyLocale({ ...base, pathname, acceptLanguage: "tr" })).toBe("tr");
    }
  });

  it("never overrides an existing cookie", () => {
    for (const pathname of legal) {
      expect(decideProxyLocale({ ...base, pathname, cookieLocale: "tr" })).toBeNull();
      expect(decideProxyLocale({ ...base, pathname, cookieLocale: "en", acceptLanguage: "de" })).toBeNull();
    }
  });

  it("does not accept ?lang= on the legal pages (only / has hreflang URLs)", () => {
    expect(decideProxyLocale({ ...base, pathname: "/impressum", langParam: "en", cookieLocale: "tr" })).toBeNull();
  });

  it("keeps tr on product routes (no regression)", () => {
    for (const pathname of ["/dashboard", "/auth/login", "/auth/register"]) {
      expect(decideProxyLocale({ ...base, pathname })).toBe(DEFAULT_LOCALE);
    }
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
