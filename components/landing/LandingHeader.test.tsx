import { fireEvent, render, screen } from "@testing-library/react";
import LandingHeader from "./LandingHeader";

const setLocale = jest.fn();

jest.mock("@/i18n/client", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => ({ locale: "en", setLocale, isPending: false }),
}));

beforeEach(() => setLocale.mockClear());

describe("LandingHeader", () => {
  it("links to the login page for visitors", () => {
    render(<LandingHeader loggedIn={false} contactHref="mailto:a@b.co" />);
    const login = screen.getByRole("link", { name: "login" });
    expect(login.getAttribute("href")).toBe("/auth/login");
    expect(screen.queryByRole("link", { name: "dashboard" })).toBeNull();
  });

  it("links to the dashboard when a session cookie is present", () => {
    render(<LandingHeader loggedIn contactHref="mailto:a@b.co" />);
    expect(screen.getByRole("link", { name: "dashboard" }).getAttribute("href")).toBe("/dashboard");
  });

  it("points the call to action at the contact href", () => {
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    expect(screen.getByRole("link", { name: "cta" }).getAttribute("href")).toBe("/impressum");
  });

  it("opens the mobile menu and closes it with Escape", () => {
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    const toggle = screen.getByRole("button", { name: "menu" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "close" }).getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("landing-mobile-menu")).not.toBeNull();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.getElementById("landing-mobile-menu")).toBeNull();
  });

  it("switches the locale only to supported values", () => {
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    const select = screen.getByLabelText("language");
    fireEvent.change(select, { target: { value: "de" } });
    expect(setLocale).toHaveBeenCalledWith("de");
  });
});
