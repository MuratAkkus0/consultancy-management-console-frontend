import { resolvePublicSiteUrl } from "./site-config";

// AKK-439 item 1: the public site (canonical, og:url, sitemap, robots) can
// live on a different host than the app, whose URL is also the auth/API base.

describe("resolvePublicSiteUrl", () => {
  const app = "https://app.akkusstudio.com";

  it("falls back to SITE_URL when NEXT_PUBLIC_PUBLIC_SITE_URL is unset or blank", () => {
    expect(resolvePublicSiteUrl(undefined, app)).toBe(app);
    expect(resolvePublicSiteUrl("", app)).toBe(app);
    expect(resolvePublicSiteUrl("   ", app)).toBe(app);
  });

  it("uses the override and strips trailing slashes", () => {
    expect(resolvePublicSiteUrl("https://akkusstudio.com", app)).toBe("https://akkusstudio.com");
    expect(resolvePublicSiteUrl(" https://akkusstudio.com/ ", app)).toBe("https://akkusstudio.com");
    expect(resolvePublicSiteUrl("https://akkusstudio.com//", app)).toBe("https://akkusstudio.com");
  });
});

describe("site-config env wiring", () => {
  const ORIGINAL = { ...process.env };
  afterEach(() => {
    process.env = { ...ORIGINAL };
    jest.resetModules();
  });

  const load = () => {
    let mod: typeof import("./site-config") | undefined;
    jest.isolateModules(() => {
      mod = jest.requireActual<typeof import("./site-config")>("./site-config");
    });
    return mod!;
  };

  it("PUBLIC_SITE_URL equals SITE_URL when only NEXT_PUBLIC_SITE_URL is set", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://app.akkusstudio.com";
    delete process.env.NEXT_PUBLIC_PUBLIC_SITE_URL;
    const { SITE_URL, PUBLIC_SITE_URL } = load();
    expect(SITE_URL).toBe("https://app.akkusstudio.com");
    expect(PUBLIC_SITE_URL).toBe("https://app.akkusstudio.com");
  });

  it("PUBLIC_SITE_URL takes the override while SITE_URL (auth/API base) stays the app host", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://app.akkusstudio.com";
    process.env.NEXT_PUBLIC_PUBLIC_SITE_URL = "https://akkusstudio.com";
    const { SITE_URL, PUBLIC_SITE_URL } = load();
    expect(SITE_URL).toBe("https://app.akkusstudio.com");
    expect(PUBLIC_SITE_URL).toBe("https://akkusstudio.com");
  });
});
