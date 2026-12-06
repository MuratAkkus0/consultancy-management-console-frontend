import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdvisorAppointmentForm from "./AdvisorAppointmentForm";
import { ApiError } from "@/lib/api/client";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});

const students = [{ userId: "s1", firstName: "Ada", lastName: "L" }];

const fillValid = () => {
  fireEvent.change(screen.getByLabelText("Öğrenci"), { target: { value: "s1" } });
  fireEvent.change(screen.getByLabelText("Başlık"), { target: { value: " Intro " } });
  fireEvent.change(screen.getByLabelText("Tarih"), { target: { value: "2026-12-10" } });
  fireEvent.change(screen.getByLabelText("Başlangıç"), { target: { value: "10:00" } });
  fireEvent.change(screen.getByLabelText("Bitiş"), { target: { value: "10:45" } });
};

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Oluştur" }));

describe("AdvisorAppointmentForm validation", () => {
  it("marks missing required fields before saving", async () => {
    const onSave = jest.fn();
    render(<AdvisorAppointmentForm students={students} onSave={onSave} onClose={jest.fn()} />);

    submit();

    expect(await screen.findAllByText("This field is required.")).toHaveLength(5);
    expect(screen.getByLabelText("Başlık")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("rejects an end time that is not after the start time", async () => {
    const onSave = jest.fn();
    render(<AdvisorAppointmentForm students={students} onSave={onSave} onClose={jest.fn()} />);
    fillValid();
    fireEvent.change(screen.getByLabelText("Bitiş"), { target: { value: "09:00" } });

    submit();

    expect(await screen.findByText(/en az 5 dakika/)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("sends trimmed values without empty optional fields", async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<AdvisorAppointmentForm students={students} onSave={onSave} onClose={jest.fn()} />);
    fillValid();

    submit();

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const data = onSave.mock.calls[0][0];
    expect(data).toMatchObject({ studentId: "s1", title: "Intro", durationMinutes: 45, appointmentType: "online" });
    expect(data).not.toHaveProperty("meetingLink");
    expect(data).not.toHaveProperty("description");
  });

  it("shows API field errors under their fields and never the bare message or raw issues", async () => {
    const onSave = jest.fn().mockRejectedValue(
      new ApiError(
        400,
        "Validation failed",
        [{ path: ["meetingLink"], code: "invalid_format" }],
        [
          { field: "meetingLink", rule: "invalid_url", message: "Invalid URL" },
          { field: "durationMinutes", rule: "too_big", params: { max: 480, inclusive: true }, message: "Too big" },
          { field: "consultantId", rule: "invalid_format", message: "Invalid UUID" },
        ]
      )
    );
    render(<AdvisorAppointmentForm students={students} onSave={onSave} onClose={jest.fn()} />);
    fillValid();
    fireEvent.change(screen.getByLabelText("Toplantı Linki"), { target: { value: "zoom" } });

    submit();

    expect(await screen.findByText("Enter a valid link, e.g. https://example.com.")).toBeInTheDocument();
    expect(screen.getByLabelText("Toplantı Linki")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Must be at most 480.")).toBeInTheDocument();
    // consultantId has no input, so it is listed in the summary with its label.
    expect(
      screen.getByText("Please correct the highlighted fields. Danışman: This value has an invalid format.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
    expect(screen.queryByText(/invalid_format"/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Toplantı Linki"), { target: { value: "https://zoom.us/j/1" } });
    expect(screen.queryByText("Enter a valid link, e.g. https://example.com.")).not.toBeInTheDocument();
  });
});
