import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

// /impressum and /datenschutz fall back to these locale texts whenever nothing
// is published in the CMS (components/site-content/LegalContentPage.tsx). The
// public site must never show the setup placeholder or an unresolved draft
// marker there (AKK-379, AKK-415).

/** The setup placeholder in every locale, title and body. */
const PLACEHOLDERS = [
  /Organisationsspezifisch/i,
  /von der Organisation bereitgestellt/i,
  /Organi[sz]ation-specific/i,
  /supplied by the organi[sz]ation/i,
  /Kuruma özel/i,
  /kurum tarafından sağlanır/i,
];

/** Draft markers such as "[zu bestätigen]", "[to be confirmed]", "[onaylanacak]" or any "[...]". */
const DRAFT_MARKERS = [
  /zu bestätigen/i,
  /to be confirmed/i,
  /onaylanacak/i,
  /\bTODO\b/,
  /\bTBD\b/,
  /\[[^\]]*\]/,
];

/** The controller / § 5 DDG contact address (AKK-378 `impressum-data` §2). */
const CONTACT_EMAIL = "murat.akkus@mail.akkusstudio.com";

type Section = { title: string; content: string };
type LegalPage = { header: { badge: string; title: string; subtitle: string }; sections: Section[] };
type Messages = { impressum: LegalPage; datenschutz: LegalPage };

const locales: Array<[string, Messages]> = [
  ["de", de],
  ["en", en],
  ["tr", tr],
];

const pages = ["impressum", "datenschutz"] as const;

const pageTexts = (page: LegalPage) => [
  page.header.badge,
  page.header.title,
  page.header.subtitle,
  ...page.sections.flatMap(({ title, content }) => [title, content]),
];

describe.each(pages)("%s locale fallback", (pageKey) => {
  it.each(locales)("contains no setup placeholder or draft marker (%s)", (_locale, messages) => {
    const page = messages[pageKey];
    expect(page.sections.length).toBeGreaterThan(0);
    for (const { title, content } of page.sections) {
      expect(title.trim()).not.toBe("");
      expect(content.trim()).not.toBe("");
    }
    for (const text of pageTexts(page)) {
      for (const pattern of [...PLACEHOLDERS, ...DRAFT_MARKERS]) {
        expect(text).not.toMatch(pattern);
      }
    }
  });

  it.each(locales)("names the controller, address and contact e-mail (%s)", (_locale, messages) => {
    const text = messages[pageKey].sections.map((s) => s.content).join("\n");
    expect(text).toContain("Murat Akkus");
    expect(text).toContain("Helmsweg 30");
    expect(text).toContain("21073 Hamburg");
    expect(text).toContain(CONTACT_EMAIL);
  });

  it("has the same number of sections in every locale", () => {
    const counts = locales.map(([, messages]) => messages[pageKey].sections.length);
    expect(new Set(counts).size).toBe(1);
  });
});

describe("datenschutz locale fallback (AKK-383 rev9 Part A)", () => {
  it("has the 13 sections of Part A, numbered in order, in every locale", () => {
    for (const [, messages] of locales) {
      const titles = messages.datenschutz.sections.map((s) => s.title);
      expect(titles).toHaveLength(13);
      titles.forEach((title, i) => expect(title.startsWith(`${i + 1}. `)).toBe(true));
    }
  });

  it("points the objection in section 4 to the rights section 11 (approved clerical fix)", () => {
    const section4 = (messages: Messages) => messages.datenschutz.sections[3].content;
    expect(section4(de)).toContain("(Abschnitt 11)");
    expect(section4(de)).not.toContain("Abschnitt 10");
    expect(section4(en)).toContain("(Section 11)");
    expect(section4(tr)).toContain("(Bölüm 11)");
    expect(de.datenschutz.sections[10].title).toBe("11. Ihre Rechte");
  });

  it.each(locales)("states the approved retention periods and processors (%s)", (_locale, messages) => {
    const text = pageTexts(messages.datenschutz).join("\n");
    for (const fact of [
      "12", "365", "27", "14", "7",
      "netcup GmbH", "Cloudflare", "AgentMail", "Amazon Simple Email Service",
      "Amazon Web Services EMEA SARL", "Sendinblue SAS (Brevo)", "no-reply@akkusstudio.com",
      "NEXT_LOCALE", "better-auth.session_token", "__Secure-better-auth.session_token",
      "pwa-install-v1", "/sw.js", "HmbBfDI", "Ludwig-Erhard-Straße 22",
      "Art. 21", "Art. 77", "Art. 45", "§ 257 HGB", "§ 147 AO",
    ]) {
      expect(text).toContain(fact);
    }
  });

  it("keeps internal checklists (Part B/C) off the page", () => {
    for (const [, messages] of locales) {
      const text = pageTexts(messages.datenschutz).join("\n");
      expect(text).not.toMatch(/Teil [ABC]\b|Root-Switch|AKK-\d+|Owner:/);
    }
  });
});
