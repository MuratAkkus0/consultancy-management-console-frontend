import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CreateCoursePage from "./page";
import { ApiError } from "@/lib/api/client";
import * as coursesApi from "@/lib/api/courses";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/app/dashboard/_component/PageTitle", () => ({ __esModule: true, default: () => null }));
jest.mock("@/lib/api/users", () => ({
  getConsultants: jest.fn().mockResolvedValue([{ id: "c1", firstName: "Ada", lastName: "L" }]),
}));
jest.mock("@/lib/api/courses", () => ({ createCourse: jest.fn() }));

const api = coursesApi as jest.Mocked<typeof coursesApi>;

const submit = () => fireEvent.click(screen.getByRole("button", { name: /Kurs Oluştur/ }));

beforeEach(() => jest.clearAllMocks());

describe("CreateCoursePage validation", () => {
  it("marks an empty course name before sending anything", async () => {
    render(<CreateCoursePage />);
    await screen.findByRole("option", { name: "Ada L" });

    submit();

    expect(await screen.findByText("This field is required.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Kurs Adı/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
    expect(screen.queryByText("Validation failed")).not.toBeInTheDocument();
    expect(api.createCourse).not.toHaveBeenCalled();
  });

  it("rejects an end date before the start date", async () => {
    const { container } = render(<CreateCoursePage />);
    fireEvent.change(screen.getByLabelText(/Kurs Adı/), { target: { value: "German A1" } });
    const [start, end] = Array.from(container.querySelectorAll('input[type="date"]'));
    fireEvent.change(start, { target: { value: "2026-12-10" } });
    fireEvent.change(end, { target: { value: "2026-12-01" } });

    submit();

    expect(await screen.findByText("The end date cannot be before the start date.")).toBeInTheDocument();
    expect(api.createCourse).not.toHaveBeenCalled();
  });

  it("leaves empty optional fields out of the request", async () => {
    api.createCourse.mockResolvedValue({} as never);
    render(<CreateCoursePage />);
    fireEvent.change(screen.getByLabelText(/Kurs Adı/), { target: { value: "  German A1 " } });

    submit();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/admin/courses"));
    expect(api.createCourse).toHaveBeenCalledWith({ courseName: "German A1" });
  });

  it("shows each API field error under its field", async () => {
    api.createCourse.mockRejectedValue(
      new ApiError(400, "Please correct the following fields: ...", [], [
        { field: "level", rule: "too_long", params: { max: 50 }, message: "Must be at most 50 characters." },
        { field: "startDate", rule: "invalid_date", message: "Enter a valid date (YYYY-MM-DD)." },
      ])
    );
    render(<CreateCoursePage />);
    fireEvent.change(screen.getByLabelText(/Kurs Adı/), { target: { value: "German A1" } });

    submit();

    expect(await screen.findByText("Must be at most 50 characters.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid date.")).toBeInTheDocument();
    expect(screen.getByText("Please correct the highlighted fields.")).toBeInTheDocument();
  });

  it("clears a field's message once the user edits it", async () => {
    render(<CreateCoursePage />);
    submit();
    await screen.findByText("This field is required.");

    fireEvent.change(screen.getByLabelText(/Kurs Adı/), { target: { value: "x" } });

    expect(screen.queryByText("This field is required.")).not.toBeInTheDocument();
  });
});
