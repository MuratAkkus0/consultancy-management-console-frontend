import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SendPayment from "./page";
import { ApiError } from "@/lib/api/client";
import * as paymentsApi from "@/lib/api/payments";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/app/dashboard/_component/PageTitle", () => ({ __esModule: true, default: () => null }));
jest.mock("@/lib/api/students", () => ({
  getStudents: jest.fn().mockResolvedValue({
    data: [{ id: "11111111-1111-4111-8111-111111111111", name: "Ada Lovelace", email: "ada@example.com" }],
  }),
}));
jest.mock("@/lib/api/payments", () => ({ createPayment: jest.fn() }));

const api = paymentsApi as jest.Mocked<typeof paymentsApi>;
const STUDENT_ID = "11111111-1111-4111-8111-111111111111";

const submit = () => fireEvent.click(screen.getByRole("button", { name: /Ödeme Oluştur/ }));

async function renderPage() {
  render(<SendPayment />);
  await screen.findByRole("option", { name: /Ada Lovelace/ });
}

beforeEach(() => jest.clearAllMocks());

describe("SendPayment validation", () => {
  it("marks the missing student and amount before sending anything", async () => {
    await renderPage();

    submit();

    expect(await screen.findAllByText("This field is required.")).toHaveLength(2);
    expect(screen.getByLabelText(/Öğrenci/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/Tutar/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(api.createPayment).not.toHaveBeenCalled();
  });

  it("rejects a zero amount", async () => {
    await renderPage();
    fireEvent.change(screen.getByLabelText(/Öğrenci/), { target: { value: STUDENT_ID } });
    fireEvent.change(screen.getByLabelText(/Tutar/), { target: { value: "0" } });

    submit();

    expect(await screen.findByText("Must be greater than 0.")).toBeInTheDocument();
    expect(api.createPayment).not.toHaveBeenCalled();
  });

  it("shows API field errors under their fields and lists the rest", async () => {
    api.createPayment.mockRejectedValue(
      new ApiError(400, "Please correct the following fields: ...", [], [
        { field: "amount", rule: "too_big", params: { max: 99999999, inclusive: true }, message: "Must be at most 99999999." },
        { field: "currency", rule: "invalid_option", message: "Select a valid option." },
      ])
    );
    await renderPage();
    fireEvent.change(screen.getByLabelText(/Öğrenci/), { target: { value: STUDENT_ID } });
    fireEvent.change(screen.getByLabelText(/Tutar/), { target: { value: "123456789" } });

    submit();

    expect(await screen.findByText("Must be at most 99999999.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Tutar/)).toHaveAttribute("aria-invalid", "true");
    // currency has no input on this form, so the summary names it.
    expect(
      screen.getByText("Please correct the highlighted fields. Para Birimi: Select a valid option.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
  });

  it("never shows the bare 'Validation failed'", async () => {
    api.createPayment.mockRejectedValue(new ApiError(400, "Validation failed"));
    await renderPage();
    fireEvent.change(screen.getByLabelText(/Öğrenci/), { target: { value: STUDENT_ID } });
    fireEvent.change(screen.getByLabelText(/Tutar/), { target: { value: "50" } });

    submit();

    expect(await screen.findByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
  });

  it("clears a field's message once the user edits it", async () => {
    await renderPage();
    submit();
    await screen.findAllByText("This field is required.");

    fireEvent.change(screen.getByLabelText(/Tutar/), { target: { value: "10" } });

    expect(screen.getAllByText("This field is required.")).toHaveLength(1);
    expect(screen.getByLabelText(/Tutar/)).not.toHaveAttribute("aria-invalid");
  });

  it("sends a valid pending payment without a payment date", async () => {
    api.createPayment.mockResolvedValue({} as never);
    await renderPage();
    fireEvent.change(screen.getByLabelText(/Öğrenci/), { target: { value: STUDENT_ID } });
    fireEvent.change(screen.getByLabelText(/Tutar/), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText(/Not/), { target: { value: "   " } });

    submit();

    await waitFor(() => expect(api.createPayment).toHaveBeenCalledTimes(1));
    expect(api.createPayment).toHaveBeenCalledWith({
      studentId: STUDENT_ID,
      amount: 50,
      currency: "EUR",
      method: "bank_transfer",
      note: undefined,
      status: "pending",
      paidAt: undefined,
    });
    expect(await screen.findByText(/Ödeme başarıyla kaydedildi/)).toBeInTheDocument();
  });
});
