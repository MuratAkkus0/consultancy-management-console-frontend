import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminRetentionPage from "./page";
import * as api from "@/lib/api/retention";
import { ApiError } from "@/lib/api/client";

jest.mock("@/i18n/client", () => {
  const { createTranslator } = jest.requireActual("@/i18n/translator");
  const en = jest.requireActual("@/i18n/locales/en.json");
  return {
    useTranslations: (ns?: string) => createTranslator(en, ns),
    useLocale: () => ({ locale: "en" }),
  };
});
jest.mock("@/app/dashboard/_component/PageTitle", () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
jest.mock("@/lib/api/retention");

const settings = (over: Partial<api.RetentionSettings> = {}): api.RetentionSettings => ({
  documentsAfterCaseClosedDays: 90,
  accountDataAfterCaseClosedDays: 180,
  inactivityMonths: 24,
  firstRunAt: null,
  updatedAt: "2026-06-01T00:00:00.000Z",
  ...over,
});
const run = (over: Partial<api.RetentionRunReport> = {}): api.RetentionRun => ({
  id: "r1",
  at: "2026-06-01T00:00:00.000Z",
  payload: {
    dryRun: true,
    firstRunDryRun: true,
    accounts: { due: 2, purged: 0 },
    documents: { due: 3, purged: 0, s3KeysQueued: 0 },
    inactivity: { notified: 1, autoClosed: 0, reset: 0 },
    ...over,
  },
});

const load = (over: {
  s?: api.RetentionSettings;
  upcoming?: api.RetentionUpcomingEntry[];
  runs?: api.RetentionRun[];
} = {}) => {
  const s = over.s ?? settings();
  (api.getRetentionSettings as jest.Mock).mockResolvedValue(s);
  (api.getRetentionUpcoming as jest.Mock).mockResolvedValue({ data: over.upcoming ?? [] });
  (api.getRetentionStatus as jest.Mock).mockResolvedValue({ settings: s, runs: over.runs ?? [] });
};
const update = api.updateRetentionSettings as jest.Mock;
const field = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement;

beforeEach(() => jest.clearAllMocks());

it("shows an error when the settings cannot be loaded", async () => {
  (api.getRetentionSettings as jest.Mock).mockRejectedValue(new Error("x"));
  (api.getRetentionUpcoming as jest.Mock).mockRejectedValue(new Error("x"));
  (api.getRetentionStatus as jest.Mock).mockRejectedValue(new Error("x"));
  render(<AdminRetentionPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
});

it("shows the periods, the upcoming list and the latest report", async () => {
  load({
    s: settings({ firstRunAt: "2026-06-01T00:00:00.000Z" }),
    upcoming: [
      { studentId: "s1", firstName: "Ada", lastName: "Lovelace", documentsPurgeAt: "2026-06-05T00:00:00.000Z", accountDataPurgeAt: null },
    ],
    runs: [run()],
  });
  render(<AdminRetentionPage />);
  expect(await screen.findByDisplayValue("90")).toBeInTheDocument();
  expect(field(/documents after/i).value).toBe("90");
  expect(field(/account data after/i).value).toBe("180");
  expect(screen.getByTestId("upcoming")).toHaveTextContent("Ada Lovelace");
  expect(screen.getByTestId("latest-run")).toHaveTextContent("Report only");
  expect(screen.getByText(/First run on/)).toBeInTheDocument();
});

it("shows empty states", async () => {
  load();
  render(<AdminRetentionPage />);
  expect(await screen.findByText("Nobody is due in the next 14 days.")).toBeInTheDocument();
  expect(screen.getByText(/No run yet/)).toBeInTheDocument();
});

it("shows a real run without the report-only label", async () => {
  load({ runs: [run({ dryRun: false, firstRunDryRun: false })] });
  render(<AdminRetentionPage />);
  expect(await screen.findByTestId("latest-run")).toHaveTextContent(/^Run:/);
});

it("saves a changed period", async () => {
  load();
  update.mockResolvedValue(settings({ documentsAfterCaseClosedDays: 60 }));
  render(<AdminRetentionPage />);
  await screen.findByDisplayValue("90");
  const save = screen.getByRole("button", { name: "Save" });
  expect(save).toBeDisabled();
  fireEvent.change(field(/documents after/i), { target: { value: "60" } });
  fireEvent.click(save);
  expect(await screen.findByText("Saved.")).toBeInTheDocument();
  expect(update).toHaveBeenCalledWith({
    documentsAfterCaseClosedDays: 60,
    accountDataAfterCaseClosedDays: 180,
    inactivityMonths: 24,
  });
});

it("blocks values outside the allowed range", async () => {
  load();
  render(<AdminRetentionPage />);
  await screen.findByDisplayValue("90");
  fireEvent.change(field(/documents after/i), { target: { value: "29" } });
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(field(/documents after/i), { target: { value: "731" } });
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  fireEvent.change(field(/documents after/i), { target: { value: "1.5" } });
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
});

it("switching a period off asks for confirmation and sends confirmDisable", async () => {
  load();
  update.mockResolvedValue(settings({ accountDataAfterCaseClosedDays: null }));
  render(<AdminRetentionPage />);
  await screen.findByDisplayValue("90");
  fireEvent.change(field(/account data after/i), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(update).not.toHaveBeenCalled();
  expect(screen.getByText("Switch off automatic deletion?")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Switch off" }));
  await waitFor(() => expect(update).toHaveBeenCalled());
  expect(update).toHaveBeenCalledWith({
    documentsAfterCaseClosedDays: 90,
    accountDataAfterCaseClosedDays: null,
    inactivityMonths: 24,
    confirmDisable: true,
  });
  expect(await screen.findByText("Saved.")).toBeInTheDocument();
});

it("cancelling the switch-off sends nothing", async () => {
  load();
  render(<AdminRetentionPage />);
  await screen.findByDisplayValue("90");
  fireEvent.change(field(/documents after/i), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(update).not.toHaveBeenCalled();
});

it("shows the server's message when saving fails, and a generic one otherwise", async () => {
  load();
  update.mockRejectedValueOnce(new ApiError(400, "Number must be at least 30"));
  render(<AdminRetentionPage />);
  await screen.findByDisplayValue("90");
  fireEvent.change(field(/documents after/i), { target: { value: "60" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("at least 30");

  update.mockRejectedValueOnce(new Error("boom"));
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("could not be saved"),
  );
});
