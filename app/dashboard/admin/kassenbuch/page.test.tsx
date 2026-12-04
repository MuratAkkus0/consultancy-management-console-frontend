import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import KassenbuchPage from "./page";
import { ApiError } from "@/lib/api/client";
import * as kassenbuchApi from "@/lib/api/kassenbuch";
import * as offline from "@/lib/kassenbuchOffline";
import type { KassenbuchEntry } from "@/types/kassenbuch";

jest.mock("@/i18n/client", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => ({ locale: "en" }),
}));
jest.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: { user: { id: "admin-1", role: "admin" } }, isPending: false }),
}));
jest.mock("@/app/dashboard/_component/PageTitle", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/lib/api/kassenbuch", () => ({
  getKassenbuchEntries: jest.fn(),
  createKassenbuchEntry: jest.fn(),
  deleteKassenbuchEntry: jest.fn(),
  getKassenbuchFileUrl: jest.fn(),
}));
jest.mock("@/lib/kassenbuchOffline", () => ({
  isPendingEntry: (entry: { id: string }) => entry.id.startsWith("local:"),
  listPendingEntries: jest.fn(),
  migrateLegacyEntries: jest.fn(),
  removePendingEntry: jest.fn(),
  savePendingEntry: jest.fn(),
}));

const api = kassenbuchApi as jest.Mocked<typeof kassenbuchApi>;
const store = offline as jest.Mocked<typeof offline>;
const REJECTED_MESSAGE =
  "The uploaded file does not match the declared size/type. Please upload it again.";
const STALE_MESSAGE =
  "The stored file no longer matches the confirmed upload. Please upload it again.";

const invoice: KassenbuchEntry = {
  id: "inv-1",
  type: "expense",
  title: "Office rent",
  description: "December",
  amount: 950,
  currency: "€",
  date: `${new Date().getFullYear()}-01-15`,
  fileName: "rent.pdf",
  fileType: "application/pdf",
  createdAt: "2026-12-01T10:00:00.000Z",
};

beforeEach(() => {
  jest.clearAllMocks();
  store.migrateLegacyEntries.mockResolvedValue(undefined as never);
  store.removePendingEntry.mockResolvedValue(undefined as never);
  store.listPendingEntries.mockResolvedValue([]);
  api.getKassenbuchEntries.mockResolvedValue([]);
});

describe("Kassenbuch page: invoice confirm 422", () => {
  const pending = {
    key: "admin-1:client-1",
    ownerId: "admin-1",
    clientId: "client-1",
    entry: { ...invoice, id: "local:client-1" },
    file: new Blob(["%PDF"], { type: "application/pdf" }),
  };

  it("shows an inline upload-again error and drops the rejected local copy", async () => {
    store.listPendingEntries.mockResolvedValue([pending]);
    api.createKassenbuchEntry.mockRejectedValue(new ApiError(422, REJECTED_MESSAGE));
    render(<KassenbuchPage />);

    const message = await screen.findByText(`Office rent: ${REJECTED_MESSAGE}`);
    const alert = message.closest("[role=alert]") as HTMLElement;
    expect(within(alert).getByRole("button", { name: "actions.upload" })).toBeTruthy();
    expect(store.removePendingEntry).toHaveBeenCalledWith("admin-1:client-1");
  });

  it("opens the upload form prefilled with the rejected invoice", async () => {
    store.listPendingEntries.mockResolvedValue([pending]);
    api.createKassenbuchEntry.mockRejectedValue(new ApiError(422, REJECTED_MESSAGE));
    render(<KassenbuchPage />);

    const message = await screen.findByText(`Office rent: ${REJECTED_MESSAGE}`);
    fireEvent.click(
      within(message.closest("[role=alert]") as HTMLElement).getByRole("button", { name: "actions.upload" })
    );

    expect(screen.getByText("modalTitle")).toBeTruthy();
    expect((screen.getByPlaceholderText("titlePlaceholder") as HTMLInputElement).value).toBe("Office rent");
  });
});

describe("Kassenbuch page: several confirm 422s in one sync", () => {
  it("shows a notice for every rejected invoice", async () => {
    const pendingEntry = (n: number, title: string) => ({
      key: `admin-1:client-${n}`,
      ownerId: "admin-1",
      clientId: `client-${n}`,
      entry: { ...invoice, id: `local:client-${n}`, title },
      file: new Blob(["%PDF"], { type: "application/pdf" }),
    });
    store.listPendingEntries.mockResolvedValue([pendingEntry(1, "Office rent"), pendingEntry(2, "Phone bill")]);
    api.createKassenbuchEntry.mockRejectedValue(new ApiError(422, REJECTED_MESSAGE));
    render(<KassenbuchPage />);

    expect(await screen.findByText(`Office rent: ${REJECTED_MESSAGE}`)).toBeTruthy();
    expect(await screen.findByText(`Phone bill: ${REJECTED_MESSAGE}`)).toBeTruthy();
    expect(store.removePendingEntry).toHaveBeenCalledTimes(2);
  });
});

describe("Kassenbuch page: invoice download-url 409", () => {
  it("shows only the message for a numbered invoice, without a re-upload that would duplicate its number", async () => {
    api.getKassenbuchEntries.mockResolvedValue([{ ...invoice, type: "income", invoiceNumber: "R-1" }]);
    api.getKassenbuchFileUrl.mockRejectedValue(new ApiError(409, STALE_MESSAGE));
    render(<KassenbuchPage />);

    const download = await screen.findByRole("button", { name: "rent.pdf" });
    await act(async () => {
      fireEvent.click(download);
    });

    const message = await screen.findByText(`Office rent: ${STALE_MESSAGE}`);
    const alert = message.closest("[role=alert]") as HTMLElement;
    expect(within(alert).queryByRole("button")).toBeNull();
    expect(screen.queryByText("modalTitle")).toBeNull();
  });

  it("shows the backend message and opens the upload form for the same invoice", async () => {
    api.getKassenbuchEntries.mockResolvedValue([invoice]);
    api.getKassenbuchFileUrl.mockRejectedValue(new ApiError(409, STALE_MESSAGE));
    render(<KassenbuchPage />);

    const download = await screen.findByRole("button", { name: "rent.pdf" });
    await act(async () => {
      fireEvent.click(download);
    });

    expect(api.getKassenbuchFileUrl).toHaveBeenCalledWith("inv-1");
    const message = await screen.findByText(`Office rent: ${STALE_MESSAGE}`);
    fireEvent.click(
      within(message.closest("[role=alert]") as HTMLElement).getByRole("button", { name: "actions.upload" })
    );

    await waitFor(() => expect(screen.getByText("modalTitle")).toBeTruthy());
    expect((screen.getByPlaceholderText("titlePlaceholder") as HTMLInputElement).value).toBe("Office rent");
  });
});
