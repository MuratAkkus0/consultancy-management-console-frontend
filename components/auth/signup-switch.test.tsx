import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { LoginView } from "./LoginView";
import RegisterPage from "@/app/(public)/auth/register/page";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/i18n/server", () => ({ getTranslations: jest.fn() }));
jest.mock("@/i18n/actions", () => ({ setLocaleAction: jest.fn() }));
jest.mock("@/lib/auth-client", () => ({ signIn: { email: jest.fn() } }));
jest.mock("@/components/pageheader/page", () => ({ PageHeader: () => null }));
jest.mock("@/components/auth/RegisterView", () => ({
  RegisterView: () => <div data-testid="register-form" />,
}));
const redirect = jest.fn((to: string) => {
  throw new Error(`NEXT_REDIRECT:${to}`);
});
jest.mock("next/navigation", () => ({
  redirect: (to: string) => redirect(to),
}));

const saved = process.env.NEXT_PUBLIC_SIGNUP_ENABLED;
afterEach(() => {
  if (saved === undefined) delete process.env.NEXT_PUBLIC_SIGNUP_ENABLED;
  else process.env.NEXT_PUBLIC_SIGNUP_ENABLED = saved;
  redirect.mockClear();
});

const registerLink = () =>
  document.querySelector('a[href="/auth/register"]');

describe("NEXT_PUBLIC_SIGNUP_ENABLED", () => {
  it("shows the register link and form when unset", () => {
    delete process.env.NEXT_PUBLIC_SIGNUP_ENABLED;
    render(<LoginView />);
    expect(registerLink()).toBeInTheDocument();
    render(RegisterPage());
    expect(screen.getByTestId("register-form")).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("hides the link and redirects the register page when false", () => {
    process.env.NEXT_PUBLIC_SIGNUP_ENABLED = "false";
    render(<LoginView />);
    expect(registerLink()).not.toBeInTheDocument();
    expect(() => RegisterPage()).toThrow("NEXT_REDIRECT:/auth/login");
  });
});
