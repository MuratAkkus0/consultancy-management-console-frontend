import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CaseClosureControl from "./CaseClosureControl";
import * as students from "@/lib/api/students";
import * as retention from "@/lib/api/retention";
import { ApiError } from "@/lib/api/client";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return { useTranslations: (ns?: string) => createTranslator(en, ns) };
});
jest.mock("@/lib/api/students");
jest.mock("@/lib/api/retention");

const getStudent = students.getStudentById as jest.Mock;
const close = retention.closeCase as jest.Mock;
const reopen = retention.reopenCase as jest.Mock;

const profile = (over: Record<string, unknown> = {}) => ({
  studentProfile: {
    caseClosedAt: null,
    caseClosedBy: null,
    retentionHoldUntil: null,
    documentsPurgedAt: null,
    ...over,
  },
});
const state = (over: Record<string, unknown> = {}) => ({
  studentId: "s1",
  caseClosedAt: null,
  caseClosedBy: null,
  retentionHoldUntil: null,
  documentsPurgedAt: null,
  ...over,
});

beforeEach(() => jest.clearAllMocks());

it("shows nothing when the student cannot be read", async () => {
  getStudent.mockRejectedValue(new Error("offline"));
  const { container } = render(<CaseClosureControl studentId="s1" />);
  await waitFor(() => expect(getStudent).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

it("treats a student without a profile as open", async () => {
  getStudent.mockResolvedValue({ studentProfile: null });
  render(<CaseClosureControl studentId="s1" />);
  expect(await screen.findByText("Case is open")).toBeInTheDocument();
});

it("asks for confirmation before closing, then shows the closed state", async () => {
  getStudent.mockResolvedValue(profile());
  close.mockResolvedValue(state({ caseClosedAt: "2026-06-01T10:00:00.000Z" }));
  render(<CaseClosureControl studentId="s1" />);

  fireEvent.click(await screen.findByRole("button", { name: "Close case" }));
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText("Close this case?")).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole("button", { name: "Close case" }).at(-1)!);
  expect(await screen.findByText("Case is closed")).toBeInTheDocument();
  expect(close).toHaveBeenCalledWith("s1");
  expect(screen.getByRole("button", { name: "Reopen case" })).toBeEnabled();
});

it("cancelling the confirmation closes nothing", async () => {
  getStudent.mockResolvedValue(profile());
  render(<CaseClosureControl studentId="s1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Close case" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(close).not.toHaveBeenCalled();
  expect(screen.queryByText("Close this case?")).not.toBeInTheDocument();
});

it("reopens a closed case and shows a hold date", async () => {
  getStudent.mockResolvedValue(
    profile({
      caseClosedAt: "2026-06-01T10:00:00.000Z",
      retentionHoldUntil: "2027-01-01T00:00:00.000Z",
    }),
  );
  reopen.mockResolvedValue(state());
  render(<CaseClosureControl studentId="s1" />);
  expect(await screen.findByText(/Legal hold until/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reopen case" }));
  expect(await screen.findByText("Case is open")).toBeInTheDocument();
});

it("cannot reopen once the documents were deleted", async () => {
  getStudent.mockResolvedValue(
    profile({
      caseClosedAt: "2026-06-01T10:00:00.000Z",
      documentsPurgedAt: "2026-09-01T10:00:00.000Z",
    }),
  );
  render(<CaseClosureControl studentId="s1" />);
  expect(await screen.findByText(/cannot be reopened/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reopen case" })).toBeDisabled();
});

it("shows the server's refusal and keeps the state", async () => {
  getStudent.mockResolvedValue(profile({ caseClosedAt: "2026-06-01T10:00:00.000Z" }));
  reopen.mockRejectedValue(new ApiError(409, "The documents were already purged"));
  render(<CaseClosureControl studentId="s1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Reopen case" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("already purged");
  expect(screen.getByText("Case is closed")).toBeInTheDocument();
});

it("shows a generic message for an unexpected failure", async () => {
  getStudent.mockResolvedValue(profile());
  close.mockRejectedValue(new Error("boom"));
  render(<CaseClosureControl studentId="s1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Close case" }));
  fireEvent.click(screen.getAllByRole("button", { name: "Close case" }).at(-1)!);
  expect(await screen.findByRole("alert")).toHaveTextContent("The action failed.");
});
