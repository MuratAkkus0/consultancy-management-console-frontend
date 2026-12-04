import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom";
import LegalView from "./LegalView";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import tr from "@/i18n/locales/tr.json";

jest.mock("./common", () => ({ ContentBanner: () => null }));
afterEach(cleanup);

describe.each([["de", de], ["en", en], ["tr", tr]] as const)("%s Impressum fallback", (_locale, messages) => {
  it("renders the locale contact address as a mailto link", () => {
    render(<LegalView content={messages.impressum} />);
    expect(screen.getByRole("link", { name: "murat.akkus@mail.akkusstudio.com" }))
      .toHaveAttribute("href", "mailto:murat.akkus@mail.akkusstudio.com");
    expect(screen.queryByRole("link", { name: "jonas.mueller@mail.akkusstudio.com" })).not.toBeInTheDocument();
  });
});

it("keeps supplied markup as text", () => {
  const { container } = render(<LegalView content={{ sections: [{ content: '<script>alert(1)</script>' }] }} />);
  expect(container.querySelector("script")).toBeNull();
  expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
});
