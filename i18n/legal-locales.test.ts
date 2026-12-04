import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

// /impressum falls back to these locale texts whenever nothing is published in
// the CMS (components/site-content/LegalContentPage.tsx). The public site must
// never show the setup placeholder there (AKK-379).

/** The setup placeholder in every locale, title and body. */
const PLACEHOLDERS = [
  /Organisationsspezifisch/i,
  /von der Organisation bereitgestellt/i,
  /Organi[sz]ation-specific/i,
  /supplied by the organi[sz]ation/i,
  /Kuruma özel/i,
  /kurum tarafından sağlanır/i,
];

/** The § 5 DDG contact address (AKK-378 `impressum-data` §2). */
const IMPRESSUM_EMAIL = "murat.akkus@mail.akkusstudio.com";

type Section = { title: string; content: string };

const locales: Array<[string, { impressum: { sections: Section[] } }]> = [
  ["de", de],
  ["en", en],
  ["tr", tr],
];

describe("impressum locale fallback", () => {
  it.each(locales)("contains no setup placeholder (%s)", (_locale, messages) => {
    const { sections } = messages.impressum;
    expect(sections.length).toBeGreaterThan(0);
    for (const { title, content } of sections) {
      expect(title.trim()).not.toBe("");
      expect(content.trim()).not.toBe("");
      for (const pattern of PLACEHOLDERS) {
        expect(title).not.toMatch(pattern);
        expect(content).not.toMatch(pattern);
      }
    }
  });

  it.each(locales)("names the provider, address and contact e-mail (%s)", (_locale, messages) => {
    const text = messages.impressum.sections.map((s) => s.content).join("\n");
    expect(text).toContain("Murat Akkus");
    expect(text).toContain("Helmsweg 30");
    expect(text).toContain("21073 Hamburg");
    expect(text).toContain(IMPRESSUM_EMAIL);
  });

  it("has the same number of sections in every locale", () => {
    const counts = locales.map(([, messages]) => messages.impressum.sections.length);
    expect(new Set(counts).size).toBe(1);
  });
});
