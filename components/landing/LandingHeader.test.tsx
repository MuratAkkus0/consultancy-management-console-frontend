import { act, fireEvent, render, screen } from "@testing-library/react";
import LandingHeader from "./LandingHeader";

const setLocaleAction = jest.fn<Promise<void>, [string]>(() => Promise.resolve());
const replace = jest.fn();
const refresh = jest.fn();

jest.mock("@/i18n/client", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => ({ locale: "en", setLocale: jest.fn(), isPending: false }),
}));
jest.mock("@/i18n/actions", () => ({
  setLocaleAction: (locale: string) => setLocaleAction(locale),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
}));

beforeEach(() => {
  setLocaleAction.mockClear();
  replace.mockClear();
  refresh.mockClear();
  window.history.replaceState(null, "", "/");
});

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

  it("leaves an outdated ?lang= URL when switching language (QA AKK-339 #1)", async () => {
    window.history.replaceState(null, "", "/?lang=en");
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("language"), { target: { value: "tr" } });
    });
    expect(setLocaleAction).toHaveBeenCalledWith("tr");
    expect(replace).toHaveBeenCalledWith("/?lang=tr", { scroll: false });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("goes to the bare domain for German", async () => {
    window.history.replaceState(null, "", "/?lang=en");
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("language"), { target: { value: "de" } });
    });
    expect(setLocaleAction).toHaveBeenCalledWith("de");
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("only refreshes when already on the target URL", async () => {
    window.history.replaceState(null, "", "/?lang=tr");
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("language"), { target: { value: "tr" } });
    });
    expect(refresh).toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("ignores unsupported values", async () => {
    render(<LandingHeader loggedIn={false} contactHref="/impressum" />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("language"), { target: { value: "fr" } });
    });
    expect(setLocaleAction).not.toHaveBeenCalled();
  });
});
