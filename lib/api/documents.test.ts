import { createDocumentUpload, getAllStudentDocuments, uploadFileToUrl, type ApiDocument } from "./documents";
import { apiFetch } from "./client";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));

it("loads every page of a student's uploaded documents", async () => {
  const first = Array.from({ length: 100 }, (_, index) => ({ id: `doc-${index}` })) as ApiDocument[];
  const last = [{ id: "doc-100" }] as ApiDocument[];
  const fetchMock = apiFetch as jest.Mock;
  fetchMock.mockResolvedValueOnce({ data: first, pagination: { page: 1, limit: 100, total: 101 } });
  fetchMock.mockResolvedValueOnce({ data: last, pagination: { page: 2, limit: 100, total: 101 } });

  const result = await getAllStudentDocuments("student-1");
  expect(result).toHaveLength(101);
  expect(result.at(-1)?.id).toBe("doc-100");
  expect(fetchMock).toHaveBeenCalledWith("/api/v1/documents?studentId=student-1&page=2&limit=100");
});

describe("signed upload headers", () => {
  const fetchMock = apiFetch as jest.Mock;
  const signed = {
    "Content-Type": "application/pdf",
    "x-amz-server-side-encryption": "AES256",
  };

  afterEach(() => {
    fetchMock.mockReset();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it("returns the headers the backend signed into the upload URL", async () => {
    fetchMock.mockResolvedValueOnce({ document: { id: "d1" }, uploadUrl: "https://s3/put", uploadHeaders: signed });

    await expect(
      createDocumentUpload({ documentName: "a.pdf", documentTypeId: "t1", mimeType: "application/pdf", sizeBytes: 1 })
    ).resolves.toEqual({ id: "d1", uploadUrl: "https://s3/put", uploadHeaders: signed });
  });

  it("defaults to no extra headers for a backend that sends none", async () => {
    fetchMock.mockResolvedValueOnce({ document: { id: "d1" }, uploadUrl: "https://s3/put" });

    const result = await createDocumentUpload({
      documentName: "a.pdf",
      documentTypeId: "t1",
      mimeType: "application/pdf",
      sizeBytes: 1,
    });
    expect(result.uploadHeaders).toEqual({});
  });

  it("sends the signed headers with the PUT", async () => {
    const put = jest.fn().mockResolvedValue({ ok: true });
    (globalThis as { fetch?: unknown }).fetch = put;
    const file = { name: "a.pdf" } as File;

    await expect(uploadFileToUrl("https://s3/put", file, signed)).resolves.toBe(true);
    expect(put).toHaveBeenCalledWith("https://s3/put", { method: "PUT", headers: signed, body: file });
  });
});
