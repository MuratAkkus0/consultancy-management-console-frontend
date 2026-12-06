import { CONTENT_PATHS, buildSitemap } from "@/lib/site-content/sitemap";
import { PUBLIC_SITE_URL } from "@/lib/site-config";
import {
  activeStepIndex,
  buildContactHref,
  buildLandingJsonLd,
  formatCountdown,
  linkSecondsLeft,
  landingAlternates,
  landingPath,
  landingSitemapEntries,
  landingUrl,
  serializeJsonLd,
  countAt,
  easeOutCubic,
  hasSessionCookie,
  isLandingEnabled,
  scrollProgress,
} from "./landing";

describe("hasSessionCookie", () => {
  it("detects the plain and the __Secure- prefixed session cookie", () => {
    expect(hasSessionCookie(["NEXT_LOCALE", "better-auth.session_token"])).toBe(true);
    expect(hasSessionCookie(["__Secure-better-auth.session_token"])).toBe(true);
  });

  it("ignores unrelated or look-alike cookies", () => {
    expect(hasSessionCookie([])).toBe(false);
    expect(hasSessionCookie(["NEXT_LOCALE", "better-auth.session_data"])).toBe(false);
    expect(hasSessionCookie(["x-better-auth.session_token"])).toBe(false);
  });
});

describe("buildContactHref", () => {
  it("builds a mailto link with an encoded subject", () => {
    expect(buildContactHref("hello@example.com", "Demo & setup")).toBe(
      "mailto:hello@example.com?subject=Demo%20%26%20setup",
    );
  });

  it("trims the address", () => {
    expect(buildContactHref("  hello@example.com ", "x")).toBe(
      "mailto:hello@example.com?subject=x",
    );
  });

  it("falls back to the legal notice when no valid address is configured", () => {
    expect(buildContactHref(undefined, "x")).toBe("/impressum");
    expect(buildContactHref("", "x")).toBe("/impressum");
    expect(buildContactHref("not-an-email", "x")).toBe("/impressum");
    // A second "@" (e.g. an injected bcc) is rejected rather than linked.
    expect(buildContactHref("a@b.c?bcc=x@y.z", "x")).toBe("/impressum");
  });
});

describe("isLandingEnabled", () => {
  it("is on unless explicitly disabled", () => {
    expect(isLandingEnabled(undefined)).toBe(true);
    expect(isLandingEnabled("")).toBe(true);
    expect(isLandingEnabled("true")).toBe(true);
    expect(isLandingEnabled("false")).toBe(false);
    expect(isLandingEnabled(" FALSE ")).toBe(false);
  });
});

describe("easeOutCubic / countAt", () => {
  it("clamps and eases", () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
  });

  it("counts towards the target without overshooting", () => {
    expect(countAt(10, 0, 1000)).toBe(0);
    expect(countAt(10, 500, 1000)).toBe(9);
    expect(countAt(10, 1000, 1000)).toBe(10);
    expect(countAt(10, 5000, 1000)).toBe(10);
    expect(countAt(10, 0, 0)).toBe(10);
  });
});

describe("scrollProgress", () => {
  // A 2000px pinned section in an 800px viewport, offsets start/start → end/end.
  it("maps a pinned section from 0 to 1 while it scrolls through", () => {
    expect(scrollProgress(100, 2000, 800, 0, 1)).toBe(0);
    expect(scrollProgress(0, 2000, 800, 0, 1)).toBe(0);
    expect(scrollProgress(-600, 2000, 800, 0, 1)).toBeCloseTo(0.5);
    expect(scrollProgress(-1200, 2000, 800, 0, 1)).toBe(1);
    expect(scrollProgress(-5000, 2000, 800, 0, 1)).toBe(1);
  });

  it("supports offsets inside the viewport", () => {
    // Starts when the top is at 75% of the viewport (600px).
    expect(scrollProgress(600, 1000, 800, 0.75, 0.55)).toBe(0);
    // Ends when the bottom is at 55% (440px): top = 440 - 1000.
    expect(scrollProgress(-560, 1000, 800, 0.75, 0.55)).toBe(1);
  });

  it("does not divide by zero for elements shorter than the offset span", () => {
    expect(scrollProgress(-10, 0, 800, 0, 0)).toBe(1);
    expect(scrollProgress(10, 0, 800, 0, 0)).toBe(0);
  });
});

describe("activeStepIndex", () => {
  it("returns -1 before the section starts", () => {
    expect(activeStepIndex(0, 8)).toBe(-1);
    expect(activeStepIndex(-0.2, 8)).toBe(-1);
    expect(activeStepIndex(Number.NaN, 8)).toBe(-1);
  });

  it("spreads steps evenly and caps at the last one", () => {
    expect(activeStepIndex(0.01, 8)).toBe(0);
    expect(activeStepIndex(0.5, 8)).toBe(4);
    expect(activeStepIndex(0.99, 8)).toBe(7);
    expect(activeStepIndex(1, 8)).toBe(7);
    expect(activeStepIndex(1.5, 8)).toBe(7);
  });

  it("handles an empty journey", () => {
    expect(activeStepIndex(0.5, 0)).toBe(-1);
  });
});

describe("landingUrl / landingAlternates", () => {
  it("uses the bare domain for German and ?lang= for the others", () => {
    expect(landingUrl("https://akkusstudio.com", "de")).toBe("https://akkusstudio.com/");
    expect(landingUrl("https://akkusstudio.com/", "en")).toBe("https://akkusstudio.com/?lang=en");
    expect(landingUrl("https://akkusstudio.com", "tr")).toBe("https://akkusstudio.com/?lang=tr");
  });

  it("lists every locale plus x-default = German", () => {
    expect(landingAlternates("https://akkusstudio.com")).toEqual({
      tr: "https://akkusstudio.com/?lang=tr",
      en: "https://akkusstudio.com/?lang=en",
      de: "https://akkusstudio.com/",
      "x-default": "https://akkusstudio.com/",
    });
  });
});

describe("buildLandingJsonLd", () => {
  const data = buildLandingJsonLd({
    siteUrl: "https://akkusstudio.com",
    locale: "en",
    name: "Consultancy Platform",
    description: "One platform.",
  });
  const json = JSON.stringify(data);

  it("describes the organisation and the software", () => {
    const types = data["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["Organization", "SoftwareApplication"]);
    expect(json).toContain("Helmsweg 30");
    expect(json).toContain("https://akkusstudio.com/?lang=en");
  });

  it("never claims a price or a rating", () => {
    expect(json).not.toMatch(/offers|price|aggregateRating|review/i);
  });
});

describe("serializeJsonLd", () => {
  it("cannot close the surrounding script element", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("linkSecondsLeft / formatCountdown", () => {
  it("runs the 5-minute link down to zero and stays there", () => {
    expect(linkSecondsLeft(0, 6000)).toBe(300);
    expect(linkSecondsLeft(3000, 6000)).toBe(150);
    expect(linkSecondsLeft(6000, 6000)).toBe(0);
    expect(linkSecondsLeft(9000, 6000)).toBe(0);
    expect(linkSecondsLeft(-5, 6000)).toBe(300);
    expect(linkSecondsLeft(10, 0)).toBe(0);
  });

  it("formats m:ss", () => {
    expect(formatCountdown(300)).toBe("5:00");
    expect(formatCountdown(59)).toBe("0:59");
    expect(formatCountdown(61.7)).toBe("1:01");
    expect(formatCountdown(-3)).toBe("0:00");
  });
});

describe("landingSitemapEntries", () => {
  const now = new Date("2026-12-04T00:00:00.000Z");

  it("adds / with hreflang alternates when the landing page is on", () => {
    expect(landingSitemapEntries(true, "https://akkusstudio.com", now)).toEqual([
      {
        url: "https://akkusstudio.com/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1,
        alternates: {
          languages: {
            tr: "https://akkusstudio.com/?lang=tr",
            en: "https://akkusstudio.com/?lang=en",
            de: "https://akkusstudio.com/",
            "x-default": "https://akkusstudio.com/",
          },
        },
      },
    ]);
  });

  it("adds nothing when the landing page is off", () => {
    expect(landingSitemapEntries(false, "https://akkusstudio.com", now)).toEqual([]);
  });

  it("does not duplicate any URL of the content sitemap (legal pages listed once)", () => {
    const urls = [
      ...landingSitemapEntries(true, PUBLIC_SITE_URL, now),
      ...buildSitemap([], { contentPaths: CONTENT_PATHS, now }),
    ].map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.filter((url) => url.endsWith("/impressum"))).toHaveLength(1);
  });

  it("lists / as the only home page and never /home (AKK-369)", () => {
    const urls = [
      ...landingSitemapEntries(true, PUBLIC_SITE_URL, now),
      ...buildSitemap([], { contentPaths: CONTENT_PATHS, now }),
    ].map((entry) => entry.url);
    expect(urls).toContain(`${PUBLIC_SITE_URL}/`);
    expect(urls).not.toContain(`${PUBLIC_SITE_URL}/home`);
  });
});

describe("landingPath", () => {
  it("is / for German and /?lang=xx otherwise", () => {
    expect(landingPath("de")).toBe("/");
    expect(landingPath("en")).toBe("/?lang=en");
    expect(landingPath("tr")).toBe("/?lang=tr");
  });
});
