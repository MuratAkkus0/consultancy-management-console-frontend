import { hasSections } from "./LegalContentPage";

describe("hasSections", () => {
  it("is false for published content without sections, so the bundled text is used", () => {
    expect(hasSections(null)).toBe(false);
    expect(hasSections({})).toBe(false);
    expect(hasSections({ header: { title: "AGB" }, sections: [] })).toBe(false);
  });

  it("is true once at least one section is published", () => {
    expect(hasSections({ sections: [{ title: "1. Geltungsbereich", content: "Text" }] })).toBe(true);
  });
});
