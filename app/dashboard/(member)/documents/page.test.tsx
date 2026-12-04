import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import DocumentsPage from "./page";
import { ApiError } from "@/lib/api/client";
import { Toaster } from "@/components/Toast";
import * as documentsApi from "@/lib/api/documents";

jest.mock("@/i18n/client", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => ({ locale: "en" }),
}));
jest.mock("@/app/dashboard/_component/PageTitle", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/lib/api/documents", () => ({
  ...jest.requireActual("@/lib/api/documents"),
  getMyDocuments: jest.fn(),
  getMyRequiredDocuments: jest.fn(),
  getDocumentDownloadUrl: jest.fn(),
  deleteMyDocument: jest.fn(),
  createDocumentUpload: jest.fn(),
  uploadDocumentFile: jest.fn(),
  confirmDocumentUpload: jest.fn(),
}));

const api = documentsApi as jest.Mocked<typeof documentsApi>;
const STALE_MESSAGE =
  "The stored file no longer matches the confirmed upload. Please upload it again.";

const passport = {
  id: "doc-1",
  studentId: "student-1",
  documentTypeId: "type-passport",
  status: "uploaded",
  reviewStatus: "pending",
  documentName: "passport.pdf",
  mimeType: "application/pdf",
  sizeBytes: 1000,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  documentType: { id: "type-passport", code: "passport", name: "Passport" },
};

beforeEach(() => {
  jest.clearAllMocks();
  api.getMyDocuments.mockResolvedValue({
    data: [passport],
    pagination: { page: 1, limit: 20, total: 1 },
  });
  api.getMyRequiredDocuments.mockResolvedValue([]);
  api.deleteMyDocument.mockResolvedValue(undefined);
});

afterEach(() => {
  // Toasts live in a module-level store; close them so they do not leak
  // into the next test's Toaster (RTL may already have unmounted the page).
  render(<Toaster />);
  for (const close of screen.queryAllByRole("button", { name: "Close notification" })) {
    fireEvent.click(close);
  }
  cleanup();
});

async function clickDownload() {
  const [download] = await screen.findAllByTitle("actions.download");
  await act(async () => {
    fireEvent.click(download);
  });
}

describe("member documents page: download-url 409", () => {
  it("shows the backend message with an upload action", async () => {
    api.getDocumentDownloadUrl.mockRejectedValue(new ApiError(409, STALE_MESSAGE));
    render(<DocumentsPage />);

    await clickDownload();

    expect(api.getDocumentDownloadUrl).toHaveBeenCalledWith("doc-1");
    const message = await screen.findByText(STALE_MESSAGE);
    expect(
      within(message.parentElement as HTMLElement).getByRole("button", { name: "actions.upload" })
    ).toBeTruthy();
    expect(screen.queryByText("The file could not be downloaded.")).toBeNull();
  });

  it("opens the upload flow for the same document request", async () => {
    api.getDocumentDownloadUrl.mockRejectedValue(new ApiError(409, STALE_MESSAGE));
    api.createDocumentUpload.mockResolvedValue({
      id: "doc-2",
      upload: { method: "POST", url: "https://s3.example/bucket", fields: {} },
    });
    api.uploadDocumentFile.mockResolvedValue({ ok: true });
    api.confirmDocumentUpload.mockResolvedValue({ id: "doc-2", status: "uploaded" });
    const clicked: HTMLInputElement[] = [];
    const clickSpy = jest
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(function (this: HTMLInputElement) {
        clicked.push(this);
      });
    render(<DocumentsPage />);

    await clickDownload();
    const message = await screen.findByText(STALE_MESSAGE);
    fireEvent.click(
      within(message.parentElement as HTMLElement).getByRole("button", { name: "actions.upload" })
    );

    expect(clicked).toHaveLength(1);
    const input = clicked[0];
    expect(input.type).toBe("file");
    const file = new File(["%PDF"], "passport-new.pdf", { type: "application/pdf" });
    Object.defineProperty(input, "files", { value: [file] });
    await act(async () => {
      await (input.onchange as () => Promise<void>)();
    });

    await waitFor(() => expect(api.confirmDocumentUpload).toHaveBeenCalledWith("doc-2"));
    expect(api.createDocumentUpload).toHaveBeenCalledWith({
      documentName: "passport-new.pdf",
      documentTypeId: "type-passport",
      mimeType: "application/pdf",
      sizeBytes: file.size,
    });
    clickSpy.mockRestore();
  });

  it("keeps the generic error for other download failures", async () => {
    api.getDocumentDownloadUrl.mockRejectedValue(new ApiError(500, "boom"));
    render(<DocumentsPage />);

    await clickDownload();

    const message = await screen.findByText("The file could not be downloaded.");
    expect(within(message.parentElement as HTMLElement).queryByRole("button")).toBeNull();
  });
});
