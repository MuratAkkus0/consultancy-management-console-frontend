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
  recoverKassenbuchFile: jest.fn(),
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

async function clickDownload(name = "rent.pdf") {
  const download = await screen.findByRole("button", { name });
  await act(async () => {
    fireEvent.click(download);
  });
}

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
  it("offers file recovery, not the re-create form, for a numbered invoice", async () => {
    api.getKassenbuchEntries.mockResolvedValue([{ ...invoice, type: "income", invoiceNumber: "R-1" }]);
    api.getKassenbuchFileUrl.mockRejectedValue(new ApiError(409, STALE_MESSAGE));
    render(<KassenbuchPage />);

    await clickDownload();

    const message = await screen.findByText(`Office rent: ${STALE_MESSAGE}`);
    const alert = message.closest("[role=alert]") as HTMLElement;
    expect(within(alert).getByRole("button", { name: "Upload again" })).toBeTruthy();
    expect(within(alert).queryByRole("button", { name: "actions.upload" })).toBeNull();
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

describe("Kassenbuch page: file recovery for numbered invoices (AKK-302)", () => {
  const numbered: KassenbuchEntry = { ...invoice, type: "income", invoiceNumber: "R-7" };
  const newPdf = () => new File(["%PDF-1.7"], "fixed.pdf", { type: "application/pdf" });

  async function openRecovery(status: 404 | 409) {
    api.getKassenbuchFileUrl.mockRejectedValueOnce(new ApiError(status, status === 409 ? STALE_MESSAGE : "Invoice not found."));
    render(<KassenbuchPage />);
    await clickDownload();
    fireEvent.click(await screen.findByRole("button", { name: "Upload again" }));
    return screen.getByRole("dialog");
  }

  it("shows no notice or recovery button when the download works", async () => {
    api.getKassenbuchEntries.mockResolvedValue([numbered]);
    api.getKassenbuchFileUrl.mockResolvedValue("https://s3/signed");
    const open = jest.spyOn(window, "open").mockImplementation(() => null);
    render(<KassenbuchPage />);

    await clickDownload();

    expect(open).toHaveBeenCalledWith("https://s3/signed", "_blank", "noopener,noreferrer");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Upload again" })).toBeNull();
    open.mockRestore();
  });

  it("offers recovery when the stored file of a numbered invoice is missing (404)", async () => {
    api.getKassenbuchEntries.mockResolvedValue([numbered]);
    api.getKassenbuchFileUrl.mockRejectedValue(new ApiError(404, "Invoice not found."));
    render(<KassenbuchPage />);

    await clickDownload();

    const message = await screen.findByText("Office rent: The stored file of this invoice is missing. Please upload it again.");
    expect(within(message.closest("[role=alert]") as HTMLElement).getByRole("button", { name: "Upload again" })).toBeTruthy();
  });

  it("keeps the generic error for a 404 on an invoice without a number", async () => {
    api.getKassenbuchEntries.mockResolvedValue([invoice]);
    api.getKassenbuchFileUrl.mockRejectedValue(new ApiError(404, "Invoice not found."));
    render(<KassenbuchPage />);

    await clickDownload();

    expect(await screen.findByText("Invoice not found.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Upload again" })).toBeNull();
    expect(screen.queryByRole("button", { name: "actions.upload" })).toBeNull();
  });

  it("shows the invoice data read-only and only a file input", async () => {
    api.getKassenbuchEntries.mockResolvedValue([numbered]);
    const dialog = await openRecovery(409);

    expect(within(dialog).getByText("R-7")).toBeTruthy();
    expect(within(dialog).getByText(numbered.date)).toBeTruthy();
    expect(within(dialog).getByText("950.00 €")).toBeTruthy();
    expect(within(dialog).getByText("Office rent")).toBeTruthy();
    const inputs = dialog.querySelectorAll("input, select, textarea");
    expect(inputs).toHaveLength(1);
    expect((inputs[0] as HTMLInputElement).type).toBe("file");
    expect((within(dialog).getByRole("button", { name: "Upload" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("rejects a non-PDF file on the client without calling the backend", async () => {
    api.getKassenbuchEntries.mockResolvedValue([numbered]);
    const dialog = await openRecovery(409);

    fireEvent.change(within(dialog).getByLabelText("New PDF"), {
      target: { files: [new File(["x"], "photo.png", { type: "image/png" })] },
    });

    expect(within(dialog).getByRole("alert").textContent).toBe("PDF only, up to 10 MB.");
    expect((within(dialog).getByRole("button", { name: "Upload" }) as HTMLButtonElement).disabled).toBe(true);
    expect(api.recoverKassenbuchFile).not.toHaveBeenCalled();
  });

  it("recovers the file, keeps the number and refreshes the row so the download works", async () => {
    const recovered = { ...numbered, fileName: "fixed.pdf" };
    api.getKassenbuchEntries.mockResolvedValueOnce([numbered]).mockResolvedValue([recovered]);
    api.recoverKassenbuchFile.mockResolvedValue(recovered);
    const dialog = await openRecovery(409);
    const file = newPdf();

    fireEvent.change(within(dialog).getByLabelText("New PDF"), { target: { files: [file] } });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Upload" }));
    });

    expect(api.recoverKassenbuchFile).toHaveBeenCalledWith("inv-1", file, "fixed.pdf");
    expect(api.createKassenbuchEntry).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText(`Office rent: ${STALE_MESSAGE}`)).toBeNull();
    await waitFor(() => expect(api.getKassenbuchEntries).toHaveBeenCalledTimes(2));
    expect(screen.getByText(/R-7/)).toBeTruthy();

    api.getKassenbuchFileUrl.mockResolvedValueOnce("https://s3/new");
    const open = jest.spyOn(window, "open").mockImplementation(() => null);
    await clickDownload("fixed.pdf");
    expect(open).toHaveBeenCalledWith("https://s3/new", "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  it.each([
    [new ApiError(409, "The invoice file changed while recovering. Please retry."), "The invoice file changed while recovering. Please retry."],
    [new ApiError(422, REJECTED_MESSAGE), REJECTED_MESSAGE],
    [new ApiError(404, "Invoice not found."), "The invoice no longer exists. Refresh the list."],
  ])("keeps the dialog open with the error so the admin can retry (%s)", async (failure, shown) => {
    api.getKassenbuchEntries.mockResolvedValue([numbered]);
    api.recoverKassenbuchFile.mockRejectedValueOnce(failure).mockResolvedValueOnce({ ...numbered, fileName: "fixed.pdf" });
    const dialog = await openRecovery(409);

    fireEvent.change(within(dialog).getByLabelText("New PDF"), { target: { files: [newPdf()] } });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Upload" }));
    });

    expect(within(screen.getByRole("dialog")).getByRole("alert").textContent).toBe(shown);
    const retry = within(screen.getByRole("dialog")).getByRole("button", { name: "Upload" }) as HTMLButtonElement;
    expect(retry.disabled).toBe(false);
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(api.recoverKassenbuchFile).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
