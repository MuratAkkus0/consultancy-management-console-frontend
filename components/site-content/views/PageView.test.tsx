import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import PageView from "./PageView";
import { contactEmail } from "./ContactView";
import { PAGE_KEYS } from "@/lib/site-content/constants";
import type { PageContent } from "@/lib/site-content/types";

const XSS = '<img src=x onerror="alert(1)"><script>alert(2)</script>';

describe("PageView", () => {
  it("renders page text as text, never as HTML", () => {
    const { container } = render(
      <PageView
        pageKey="about"
        locale="en"
        content={{ header: { badge: "B", title: XSS, subtitle: "S" }, mission: { title: "M", text: XSS } }}
      />,
    );
    expect(container.querySelector("script, img")).toBeNull();
    expect(screen.getAllByText(XSS).length).toBeGreaterThan(0);
  });

  it("does not turn javascript: hrefs from content into links", () => {
    const { container } = render(
      <PageView
        pageKey="header"
        locale="en"
        content={{ brand: "Edu", navLinks: [{ href: "javascript:alert(1)", label: "Evil" }, { href: "/about", label: "About" }] }}
      />,
    );
    expect(container.innerHTML).not.toMatch(/javascript:/i);
    expect(screen.getByText("Evil").closest("a")).toBeNull();
    expect(screen.getByText("About").closest("a")).toHaveAttribute("href", "/about");
  });

  it("renders every page key, even with empty or malformed content", () => {
    for (const pageKey of PAGE_KEYS) {
      for (const content of [{}, { header: "oops", stats: "x", sections: 3, cards: null }] as PageContent[]) {
        expect(() => render(<PageView pageKey={pageKey} locale="en" content={content} />).unmount()).not.toThrow();
      }
    }
  });

  it("renders legal sections with lists", () => {
    render(
      <PageView
        pageKey="impressum"
        locale="de"
        content={{ header: { title: "Impressum" }, sections: [{ title: "Angaben", content: "Firma GmbH\n- Punkt eins\n- Punkt zwei" }] }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Impressum" })).toBeInTheDocument();
    expect(screen.getByText("Punkt eins").tagName).toBe("LI");
  });

  it("renders the home page sections from seed-shaped content", () => {
    render(
      <PageView
        pageKey="home"
        locale="en"
        content={{
          hero: { titleStart: "Study", titleHighlight: "abroad", titleEnd: "now", stats: [{ label: "Students", target: 500 }] },
          services: { title: "Services", items: [{ icon: "fas fa-briefcase", title: "Work", desc: "Jobs" }] },
          howToWork: { title: "How", steps: [{ title: "Step one", desc: "d" }] },
        }}
      />,
    );
    expect(screen.getByText("abroad")).toBeInTheDocument();
    expect(screen.getByText("Work")).toBeInTheDocument();
    expect(screen.getByText("Step one")).toBeInTheDocument();
  });
});

describe("contactEmail", () => {
  it("finds the first e-mail address on a contact card", () => {
    expect(contactEmail({ cards: [{ details: ["+49 1"] }, { details: [" info@example.com "] }] })).toBe("info@example.com");
    expect(contactEmail({ cards: [] })).toBe("");
  });
});
