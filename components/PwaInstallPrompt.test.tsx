import "@testing-library/jest-dom";
import { act, render, screen } from "@testing-library/react";
import PwaInstallPrompt from "./PwaInstallPrompt";

jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));
jest.mock("@/i18n/client", () => ({ useLocale: () => ({ locale: "en" }) }));

const saved = process.env.NEXT_PUBLIC_PWA_PROMPT;

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  window.matchMedia = jest.fn().mockReturnValue({ matches: false }) as never;
});
afterEach(() => {
  jest.useRealTimers();
  if (saved === undefined) delete process.env.NEXT_PUBLIC_PWA_PROMPT;
  else process.env.NEXT_PUBLIC_PWA_PROMPT = saved;
});

const show = () => {
  const view = render(<PwaInstallPrompt />);
  act(() => {
    jest.advanceTimersByTime(500);
  });
  return view;
};

describe("NEXT_PUBLIC_PWA_PROMPT", () => {
  it("shows the prompt when unset", () => {
    delete process.env.NEXT_PUBLIC_PWA_PROMPT;
    show();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("renders nothing when off", () => {
    process.env.NEXT_PUBLIC_PWA_PROMPT = "off";
    const { container } = show();
    expect(container).toBeEmptyDOMElement();
  });
});
