import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PassportNumber from "./PassportNumber";
import { revealPassportNumber } from "@/lib/api/students";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/lib/api/students", () => ({ revealPassportNumber: jest.fn() }));

const reveal = revealPassportNumber as jest.Mock;

beforeEach(() => reveal.mockReset());

describe("PassportNumber", () => {
  it("shows only the masked value and no button when the user cannot reveal (admin)", () => {
    render(<PassportNumber studentId="s1" last4="1234" isSet canReveal={false} />);
    expect(screen.getByTestId("passport-number")).toHaveTextContent("•••• ••••1234");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows a dash and no button when no number is stored", () => {
    render(<PassportNumber studentId="s1" isSet={false} canReveal />);
    expect(screen.getByTestId("passport-number")).toHaveTextContent("—");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("reveals on click, calls the endpoint once, and hides again", async () => {
    reveal.mockResolvedValue({ passportNumber: "U12345678" });
    render(<PassportNumber studentId="s1" last4="5678" isSet canReveal />);

    fireEvent.click(screen.getByRole("button", { name: /show/i }));

    await waitFor(() => expect(screen.getByTestId("passport-number")).toHaveTextContent("U12345678"));
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(reveal).toHaveBeenCalledWith("s1");

    fireEvent.click(screen.getByRole("button", { name: /hide/i }));
    expect(screen.getByTestId("passport-number")).toHaveTextContent("•••• ••••5678");
    expect(screen.getByTestId("passport-number")).not.toHaveTextContent("U12345678");
  });

  it("hides the number automatically after a while", async () => {
    jest.useFakeTimers();
    try {
      reveal.mockResolvedValue({ passportNumber: "U12345678" });
      render(<PassportNumber studentId="s1" last4="5678" isSet canReveal />);
      fireEvent.click(screen.getByRole("button", { name: /show/i }));
      await waitFor(() => expect(screen.getByTestId("passport-number")).toHaveTextContent("U12345678"));

      jest.advanceTimersByTime(31_000);

      await waitFor(() => expect(screen.getByTestId("passport-number")).toHaveTextContent("•••• ••••5678"));
    } finally {
      jest.useRealTimers();
    }
  });

  it("shows an error and keeps the mask when the request fails", async () => {
    reveal.mockRejectedValue(new Error("403"));
    render(<PassportNumber studentId="s1" last4="5678" isSet canReveal />);

    fireEvent.click(screen.getByRole("button", { name: /show/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.getByTestId("passport-number")).toHaveTextContent("•••• ••••5678");
  });
});
