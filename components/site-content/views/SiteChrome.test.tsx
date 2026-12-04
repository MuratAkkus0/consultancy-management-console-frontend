import { mapHref, navLinksFrom } from "./SiteChrome";

describe("SiteChrome links (AKK-369)", () => {
  it("points the retired CMS home path at /", () => {
    expect(mapHref("/home")).toBe("/");
    expect(mapHref("/home/")).toBe("/");
    expect(mapHref("/home?x=1")).toBe("/?x=1");
    expect(mapHref("/home#top")).toBe("/#top");
  });

  it("leaves / and other links alone", () => {
    expect(mapHref("/")).toBe("/");
    expect(mapHref("/services")).toBe("/services");
    expect(mapHref("/homepage")).toBe("/homepage");
    expect(mapHref("https://example.com/home")).toBe("https://example.com/home");
  });

  it("never renders a nav link to /home", () => {
    const links = navLinksFrom({
      navLinks: [
        { href: "/", label: "Home" },
        { href: "/home", label: "Old home" },
        { href: "/services", label: "Services" },
      ],
    });
    expect(links.map((l) => l.href)).toEqual(["/", "/", "/services"]);
  });
});
