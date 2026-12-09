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
type Messages = { impressum: LegalPage; datenschutz: LegalPage; agb: LegalPage };

const locales: Array<[string, Messages]> = [
  ["de", de],
  ["en", en],
  ["tr", tr],
];

const pages = ["impressum", "datenschutz", "agb"] as const;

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
    // The AGB name the operator through {{siteName}} instead of a person.
    expect(text).toContain(pageKey === "agb" ? "{{siteName}}" : "Murat Akkus");
    expect(text).toContain("Helmsweg 30");
    expect(text).toContain("21073 Hamburg");
    // Impressum and Datenschutz take the address from config (`{{contactEmail}}`).
    expect(text).toContain(pageKey === "agb" ? CONTACT_EMAIL : "{{contactEmail}}");
  });

  it("has the same number of sections in every locale", () => {
    const counts = locales.map(([, messages]) => messages[pageKey].sections.length);
    expect(new Set(counts).size).toBe(1);
  });
});

describe("datenschutz locale fallback (AKK-383 rev10 Part A)", () => {
  it("has the 14 sections (Part A plus the B2B first-contact section), numbered in order, in every locale", () => {
    for (const [, messages] of locales) {
      const titles = messages.datenschutz.sections.map((s) => s.title);
      expect(titles).toHaveLength(14);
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

  it("keeps internal checklists (Part B/C/D) off the page", () => {
    for (const [, messages] of locales) {
      const text = pageTexts(messages.datenschutz).join("\n");
      expect(text).not.toMatch(/Teil [ABCD]\b|Root-Switch|AKK-\d+|Owner:|Paperclip|Ledger|Runner/);
    }
  });

  it.each(locales)("describes the AI-assisted demo request chain of rev10 (%s)", (_locale, messages) => {
    const sections = messages.datenschutz.sections;
    const text = pageTexts(messages.datenschutz).join("\n");
    for (const fact of ["Anthropic", "Claude", "Composio", "Sampark, Inc. (Composio)", "Art. 22", "jonas.mueller@mail.akkusstudio.com"]) {
      expect(text).toContain(fact);
    }
    // Section 6: the four processing steps, in order.
    const steps = sections[5].content.split("\n").filter((line) => /^\d+\. /.test(line));
    expect(steps.map((line) => line.slice(0, 3))).toEqual(["1. ", "2. ", "3. ", "4. "]);
    // Section 8: both new recipients are table rows.
    expect(sections[7].content).toMatch(/^\| Anthropic \|/m);
    expect(sections[7].content).toMatch(/^\| Sampark, Inc\. \(Composio\), (USA|ABD) \|/m);
    // Section 9: third-country list names all five US recipients.
    for (const name of ["Cloudflare", "Amazon Web Services", "AgentMail", "Anthropic", "Composio"]) {
      expect(sections[8].content).toContain(name);
    }
  });

  it("no longer claims that demo requests are only read and answered by humans (rev10)", () => {
    expect(pageTexts(de.datenschutz).join("\n")).not.toContain("von Menschen gelesen");
    expect(pageTexts(en.datenschutz).join("\n")).not.toContain("read and answered by people");
    expect(pageTexts(tr.datenschutz).join("\n")).not.toContain("insanlar tarafından okunur");
    expect(de.datenschutz.sections[1].content).toContain("(bei Demo-Anfragen mit Unterstützung eines KI-Modells)");
    expect(de.datenschutz.sections[5].content).toContain("Sie können dieser Verarbeitung nach Abschnitt 11 widersprechen.");
    expect(en.datenschutz.sections[5].content).toContain("Section 11");
    expect(tr.datenschutz.sections[5].content).toContain("Bölüm 11");
  });
});

// AKK-439 item 3: the root layout's title template already appends the brand
// (`%s | <metadata.title>`), so a legal page title must not carry it again.
describe("legal page titles", () => {
  type Meta = { metadata: Record<string, { title: string }> & { title: string } };
  const brand = "{{siteName}}";
  const count = (s: string, sub: string) => s.split(sub).length - 1;

  it.each(locales)("%s: brand appears exactly once in the rendered <title>", (_, messages) => {
    const meta = (messages as unknown as Meta).metadata;
    expect(count(meta.title, brand)).toBe(1);
    for (const page of [...pages, "agb"]) {
      const own = meta[page].title;
      expect(count(own, brand)).toBe(0);
      expect(count(`${own} | ${meta.title}`, brand)).toBe(1);
    }
  });
});

describe("agb locale fallback (AKK-706)", () => {
  it.each(locales)("is a real, non-trivial text with 12 numbered sections (%s)", (_locale, messages) => {
    const { sections } = messages.agb;
    expect(sections).toHaveLength(12);
    sections.forEach(({ title }, i) => expect(title.startsWith(`${i + 1}. `)).toBe(true));
    expect(sections.map((s) => s.content).join("").length).toBeGreaterThan(3000);
  });
});

describe("single brand source (AKK-706)", () => {
  it.each(locales)("landing brand and copyright derive from {{siteName}} (%s)", (_locale, messages) => {
    const landing = (messages as unknown as { landing: { brand: string; footer: { copyright: string } } }).landing;
    expect(landing.brand).toBe("{{siteName}}");
    expect(landing.footer.copyright).toContain("{{siteName}}");
  });

  it.each(locales)("no locale text hard-codes a brand name (%s)", (_locale, messages) => {
    const json = JSON.stringify(messages);
    expect(json).not.toContain("Consultancy Console");
    expect(json).not.toMatch(/Consultanti/i);
  });
});

describe("legal contact details and B2B first contact (AKK-748)", () => {
  it.each(locales)("names the business, the MStV person and the reply time in the Impressum (%s)", (_l, messages) => {
    const text = messages.impressum.sections.map((s) => s.content).join("\n");
    expect(text).toContain("{{siteName}}");
    expect(text).toContain("Murat Akkus");
    expect(text).toContain("§ 18");
    expect(text).toContain("MStV");
    expect(text).toContain("{{contactUrl}}");
    expect(text).toMatch(/1–2/);
  });

  it.each(locales)("names the controller and covers B2B first contact in the Datenschutz (%s)", (_l, messages) => {
    const { sections } = messages.datenschutz;
    expect(sections[0].content).toContain("{{siteName}}");
    expect(sections[0].content).toContain("Murat Akkus");
    const b2b = sections[12].content;
    expect(b2b).toMatch(/Art\. 6 ?(Abs\. 1 lit\. f|\(1\) ?\(f\))/);
    expect(b2b).toMatch(/Art\. 21 ?(Abs\. 2 und 4|\(2\) (ve|and) \(4\))/);
    expect(b2b).toContain("{{contactEmail}}");
  });

  it.each(locales)("keeps the address out of the locale files (%s)", (_l, messages) => {
    expect(JSON.stringify(messages.impressum)).not.toContain("@mail.akkusstudio.com");
    expect(JSON.stringify(messages.datenschutz)).not.toContain("murat.akkus@");
  });
});
