import { apiFetch, ApiError } from "./client";
import {
  createKassenbuchEntry,
  deleteKassenbuchEntry,
  getKassenbuchEntries,
  getKassenbuchFileUrl,
  recoverKassenbuchFile,
  toKassenbuchEntry,
  type ApiInvoice,
} from "./kassenbuch";
import { uploadToStorage } from "./upload";
import { MAX_PAGES } from "./pagination";

jest.mock("./client", () => {
  const actual = jest.requireActual("./client");
  return { ...actual, apiFetch: jest.fn() };
});
jest.mock("./upload", () => {
  const actual = jest.requireActual("./upload");
  return { ...actual, uploadToStorage: jest.fn() };
});

const fetchMock = apiFetch as jest.Mock;
const uploadMock = uploadToStorage as jest.Mock;

const invoice = (over: Partial<ApiInvoice> = {}): ApiInvoice => ({
  id: "inv-1",
  type: "income",
  title: "Beratung",
  description: null,
  invoiceNumber: "R-1",
  amount: "120.50",
  currency: "EUR",
  // 23:30 UTC on Jan 31 is already Feb 1 in Berlin.
  invoiceDate: "2026-01-31T23:30:00.000Z",
  fileName: "r1.pdf",
  mimeType: "application/pdf",
  sizeBytes: 10,
  uploadStatus: "uploaded",
  createdAt: "2026-02-01T00:00:00.000Z",
  ...over,
});

const pdf = (size = 4) => new Blob(["x".repeat(size)], { type: "application/pdf" });

const baseInput = {
  type: "income" as const,
  title: "Beratung",
  description: "",
  amount: 120.5,
  currency: "€",
  date: "2026-02-01",
  clientId: "c1",
  invoiceNumber: " R-1 ",
};

beforeEach(() => {
  fetchMock.mockReset();
  uploadMock.mockReset();
});

afterEach(() => jest.restoreAllMocks());

describe("toKassenbuchEntry", () => {
  it("converts amount to a number, the currency code to a symbol and the date to Berlin time", () => {
    expect(toKassenbuchEntry(invoice())).toEqual({
      id: "inv-1",
      type: "income",
      title: "Beratung",
      description: "",
      invoiceNumber: "R-1",
      amount: 120.5,
      currency: "€",
      date: "2026-02-01",
      fileName: "r1.pdf",
      fileType: "application/pdf",
      createdAt: "2026-02-01T00:00:00.000Z",
    });
  });

  it("keeps an unknown currency code as-is", () => {
    expect(toKassenbuchEntry(invoice({ currency: "CHF" })).currency).toBe("CHF");
  });
});

describe("getKassenbuchEntries", () => {
  it("loads pages until page * limit covers the total", async () => {
    fetchMock
      .mockResolvedValueOnce({ data: [invoice({ id: "a" })], pagination: { page: 1, limit: 1, total: 2 }, summary: [] })
      .mockResolvedValueOnce({ data: [invoice({ id: "b" })], pagination: { page: 2, limit: 1, total: 2 }, summary: [] });

    const entries = await getKassenbuchEntries();

    expect(entries.map((e) => e.id)).toEqual(["a", "b"]);
    expect(fetchMock.mock.calls.map(([p]) => p)).toEqual([
      "/api/v1/invoices?page=1&limit=100",
      "/api/v1/invoices?page=2&limit=100",
    ]);
  });

  it("stops on an empty page", async () => {
    fetchMock.mockResolvedValueOnce({ data: [], pagination: { page: 1, limit: 100, total: 5 }, summary: [] });
    await expect(getKassenbuchEntries()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops on a short page even when the total claims more rows", async () => {
    fetchMock.mockResolvedValueOnce({ data: [invoice({ id: "a" })], pagination: { page: 1, limit: 100, total: 500 }, summary: [] });
    await expect(getKassenbuchEntries()).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops at MAX_PAGES when the backend never runs out of full pages", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    // A backend that ignores `page` and always reports more rows.
    fetchMock.mockImplementation(async () => ({
      data: Array.from({ length: 100 }, (_, i) => invoice({ id: `x${i}` })),
      pagination: { page: 1, limit: 100, total: Number.MAX_SAFE_INTEGER },
      summary: [],
    }));

    const entries = await getKassenbuchEntries();

    expect(fetchMock).toHaveBeenCalledTimes(MAX_PAGES);
    expect(entries).toHaveLength(MAX_PAGES * 100);
    expect(fetchMock.mock.calls.at(-1)![0]).toBe(`/api/v1/invoices?page=${MAX_PAGES}&limit=100`);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("page cap"));
  });
});

describe("createKassenbuchEntry", () => {
  it("creates the invoice, uploads the PDF and confirms it", async () => {
    fetchMock
      .mockResolvedValueOnce({ invoice: invoice({ uploadStatus: "pending" }), upload: { url: "https://s3/b", fields: { key: "k" } } })
      .mockResolvedValueOnce(invoice());
    uploadMock.mockResolvedValueOnce({ ok: true });
    const file = pdf();

    const entry = await createKassenbuchEntry({ ...baseInput, file, fileName: "scan.PDF" });

    const [createPath, createInit] = fetchMock.mock.calls[0];
    expect(createPath).toBe("/api/v1/invoices");
    expect(createInit.method).toBe("POST");
    expect(JSON.parse(createInit.body)).toEqual({
      type: "income",
      title: "Beratung",
      description: null,
      invoiceNumber: "R-1",
      amount: 120.5,
      currency: "EUR",
      invoiceDate: "2026-02-01T12:00:00.000Z",
      fileName: "scan.PDF",
      mimeType: "application/pdf",
      sizeBytes: file.size,
    });
    expect(uploadMock).toHaveBeenCalledWith(
      { method: "POST", url: "https://s3/b", fields: { key: "k" } },
      file,
      "scan.PDF"
    );
    expect(fetchMock.mock.calls[1]).toEqual(["/api/v1/invoices/inv-1/confirm", { method: "POST" }]);
    expect(entry.id).toBe("inv-1");
  });

  it("renames non-PDF file names before uploading", async () => {
    fetchMock
      .mockResolvedValueOnce({ invoice: invoice(), upload: { url: "https://s3/b", fields: {} } })
      .mockResolvedValueOnce(invoice());
    uploadMock.mockResolvedValueOnce({ ok: true });

    await createKassenbuchEntry({ ...baseInput, type: "expense", invoiceNumber: undefined, file: pdf(), fileName: "beleg.jpeg" });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.fileName).toBe("beleg.pdf");
    expect(body.invoiceNumber).toBeNull();
    expect(uploadMock.mock.calls[0][0]).toEqual({
      method: "POST",
      url: "https://s3/b",
      fields: {},
    });
  });

  it.each([
    ["tooLarge", 400, "PDF en fazla 10 MB olabilir."],
    ["rejected", 403, "PDF yüklenemedi: dosya reddedildi. Lütfen geçerli bir PDF ile tekrar deneyin."],
    ["failed", 0, "PDF yüklenemedi. Lütfen tekrar deneyin."],
  ])("maps a %s upload to an ApiError and does not confirm", async (reason, status, message) => {
    fetchMock.mockResolvedValueOnce({ invoice: invoice(), upload: { url: "https://s3/b", fields: {} } });
    uploadMock.mockResolvedValueOnce({ ok: false, reason, status });

    const err = await createKassenbuchEntry({ ...baseInput, file: pdf() }).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status, message });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a missing file, a non-PDF, an oversize PDF and income without invoice number before any request", async () => {
    await expect(createKassenbuchEntry({ ...baseInput, file: null })).rejects.toThrow("PDF document required");
    await expect(
      createKassenbuchEntry({ ...baseInput, file: new Blob(["x"], { type: "text/plain" }) })
    ).rejects.toThrow("PDF must be at most 10 MB");
    await expect(
      createKassenbuchEntry({ ...baseInput, file: pdf(10 * 1024 * 1024 + 1) })
    ).rejects.toThrow("PDF must be at most 10 MB");
    await expect(
      createKassenbuchEntry({ ...baseInput, invoiceNumber: "  ", file: pdf() })
    ).rejects.toThrow("Invoice number required for income");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("recoverKassenbuchFile", () => {
  it("starts the recovery, uploads the PDF to the presigned POST and confirms with the recovery id", async () => {
    fetchMock
      .mockResolvedValueOnce({ recoveryId: "rec-1", upload: { url: "https://s3/b", fields: { key: "k2" } } })
      .mockResolvedValueOnce(invoice({ fileName: "new.pdf" }));
    uploadMock.mockResolvedValueOnce({ ok: true });
    const file = pdf(7);

    const entry = await recoverKassenbuchFile("inv-1", file, "new.pdf");

    const [startPath, startInit] = fetchMock.mock.calls[0];
    expect(startPath).toBe("/api/v1/invoices/inv-1/file");
    expect(startInit.method).toBe("POST");
    expect(JSON.parse(startInit.body)).toEqual({ fileName: "new.pdf", mimeType: "application/pdf", sizeBytes: 7 });
    expect(uploadMock).toHaveBeenCalledWith({ method: "POST", url: "https://s3/b", fields: { key: "k2" } }, file, "new.pdf");
    const [confirmPath, confirmInit] = fetchMock.mock.calls[1];
    expect(confirmPath).toBe("/api/v1/invoices/inv-1/file/confirm");
    expect(confirmInit.method).toBe("POST");
    expect(JSON.parse(confirmInit.body)).toEqual({ recoveryId: "rec-1" });
    expect(entry).toMatchObject({ id: "inv-1", invoiceNumber: "R-1", fileName: "new.pdf" });
  });

  it("maps a failed storage upload to an ApiError and does not confirm", async () => {
    fetchMock.mockResolvedValueOnce({ recoveryId: "rec-1", upload: { url: "https://s3/b", fields: {} } });
    uploadMock.mockResolvedValueOnce({ ok: false, reason: "tooLarge", status: 400 });

    const err = await recoverKassenbuchFile("inv-1", pdf(), "a.pdf").catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, message: "PDF en fazla 10 MB olabilir." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("passes a 409 from the start request through without uploading", async () => {
    fetchMock.mockRejectedValueOnce(new ApiError(409, "This invoice's file is intact and cannot be replaced."));

    await expect(recoverKassenbuchFile("inv-1", pdf(), "a.pdf")).rejects.toMatchObject({ status: 409 });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("rejects a non-PDF or oversize file before any request", async () => {
    await expect(recoverKassenbuchFile("inv-1", new Blob(["x"], { type: "text/plain" }), "a.txt")).rejects.toThrow("PDF must be at most 10 MB");
    await expect(recoverKassenbuchFile("inv-1", pdf(10 * 1024 * 1024 + 1), "a.pdf")).rejects.toThrow("PDF must be at most 10 MB");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("delete and download", () => {
  it("encodes the id in the path", async () => {
    fetchMock.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ url: "https://s3/signed" });

    await deleteKassenbuchEntry("a/b");
    await expect(getKassenbuchFileUrl("a/b")).resolves.toBe("https://s3/signed");

    expect(fetchMock.mock.calls).toEqual([
      ["/api/v1/invoices/a%2Fb", { method: "DELETE" }],
      ["/api/v1/invoices/a%2Fb/download-url"],
    ]);
  });
});
