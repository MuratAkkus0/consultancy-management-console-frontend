import { render, screen } from "@testing-library/react";
import CountUp from "./CountUp";

describe("CountUp", () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("renders the final value (no IntersectionObserver in jsdom)", () => {
    render(<CountUp value={10} />);
    expect(screen.getByText("10").textContent).toBe("10");
  });

  it("keeps the final value when reduced motion is requested", () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    const observe = jest.fn();
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = jest.fn(() => ({
      observe,
      disconnect: jest.fn(),
    }));

    render(<CountUp value={5} />);
    expect(screen.getByText("5").textContent).toBe("5");
    expect(observe).not.toHaveBeenCalled();

    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
  });
});
