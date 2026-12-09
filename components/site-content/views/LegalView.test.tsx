import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom";
import LegalView from "./LegalView";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import tr from "@/i18n/locales/tr.json";

// The locale files keep `{{contactEmail}}` / `{{contactUrl}}`; i18n/loader.ts fills them in.
const resolve = <T,>(page: T): T =>
  JSON.parse(
    JSON.stringify(page)
      .replaceAll("{{contactEmail}}", "murat.akkus@mail.akkusstudio.com")
      .replaceAll("{{contactUrl}}", "https://akkusstudio.com/contact")
      .replaceAll("{{siteName}}", "Akkus Studio"),
  );

jest.mock("./common", () => ({ ContentBanner: () => null }));
afterEach(cleanup);

describe.each([["de", de], ["en", en], ["tr", tr]] as const)("%s Impressum fallback", (_locale, messages) => {
  it("renders the locale contact address as a mailto link", () => {
    render(<LegalView content={resolve(messages.impressum)} />);
    expect(screen.getByRole("link", { name: "murat.akkus@mail.akkusstudio.com" }))
      .toHaveAttribute("href", "mailto:murat.akkus@mail.akkusstudio.com");
    expect(screen.queryByRole("link", { name: "jonas.mueller@mail.akkusstudio.com" })).not.toBeInTheDocument();
  });
});

describe.each([["de", de], ["en", en], ["tr", tr]] as const)("%s Datenschutz fallback", (_locale, messages) => {
  it("renders the controller contact address as a mailto link", () => {
    render(<LegalView content={resolve(messages.datenschutz)} />);
    const links = screen.getAllByRole("link", { name: "murat.akkus@mail.akkusstudio.com" });
    expect(links.length).toBeGreaterThanOrEqual(2); // section 1 and section 11
    for (const link of links) expect(link).toHaveAttribute("href", "mailto:murat.akkus@mail.akkusstudio.com");
  });

  it("renders the cookie and processor tables without Markdown syntax", () => {
    const { container } = render(<LegalView content={resolve(messages.datenschutz)} />);
    expect(container.querySelectorAll("table")).toHaveLength(2);
    expect(screen.getByText("NEXT_LOCALE").tagName).toBe("CODE");
    expect(container.textContent).not.toMatch(/\*\*|\||`|---/);
  });

  it("renders the four AI-processing steps of section 6 as a numbered list (rev10)", () => {
    const { container } = render(<LegalView content={resolve(messages.datenschutz)} />);
    const lists = container.querySelectorAll("ol");
    expect(lists).toHaveLength(1);
    expect(lists[0].querySelectorAll("li")).toHaveLength(4);
    expect(lists[0].textContent).toContain("AgentMail");
    expect(lists[0].textContent).not.toMatch(/(^|\s)\d\. /);
  });
});

it("renders bold, code, tables and a blank-line list break", () => {
  const { container } = render(
    <LegalView
      content={{
        sections: [
          {
            content: "- **Zweck:** a\n- b\n\n- c\n| H1 | H2 |\n|---|---|\n| `x` | y@example.com |",
          },
        ],
      }}
    />,
  );
  expect(screen.getByText("Zweck:").tagName).toBe("STRONG");
  expect(container.querySelectorAll("ul")).toHaveLength(2);
  expect(screen.getByRole("columnheader", { name: "H1" })).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByText("x").tagName).toBe("CODE");
  expect(screen.getByRole("link", { name: "y@example.com" })).toHaveAttribute("href", "mailto:y@example.com");
});

it("renders numbered lines as an ordered list and splits mixed list types", () => {
  const { container } = render(
    <LegalView content={{ sections: [{ content: "Ablauf:\n1. eins\n2. **zwei**\n- bullet\n21073 Hamburg" }] }} />,
  );
  const ol = container.querySelector("ol");
  expect(ol).not.toBeNull();
  expect(Array.from(ol!.querySelectorAll("li")).map((li) => li.textContent)).toEqual(["eins", "zwei"]);
  expect(screen.getByText("zwei").tagName).toBe("STRONG");
  expect(container.querySelector("ul li")?.textContent).toBe("bullet");
  expect(screen.getByText("21073 Hamburg").tagName).toBe("P");
});

it("keeps supplied markup as text", () => {
  const { container } = render(<LegalView content={{ sections: [{ content: '<script>alert(1)</script>' }] }} />);
  expect(container.querySelector("script")).toBeNull();
  expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
});

describe("Impressum contact details", () => {
  it("keeps the e-mail readable for Cloudflare (email_off) and links the contact page", () => {
    const { container } = render(<LegalView content={resolve(de.impressum)} />);
    expect(container.innerHTML).toContain("<!--email_off--><a href=\"mailto:murat.akkus@mail.akkusstudio.com\"");
    expect(container.innerHTML).toContain("<!--/email_off-->");
    expect(screen.getByRole("link", { name: "https://akkusstudio.com/contact" }))
      .toHaveAttribute("href", "https://akkusstudio.com/contact");
    expect(container.textContent).toContain("Antwort innerhalb von 1–2 Werktagen");
    expect(container.textContent).toContain("Akkus Studio (Inhaber: Murat Akkus)");
    expect(container.textContent).toContain("Verantwortlich i. S. d. § 18 Abs. 2 MStV: Murat Akkus, Anschrift wie oben");
  });
});
