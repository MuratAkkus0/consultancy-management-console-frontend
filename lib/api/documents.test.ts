import {
  createDocumentForStudent,
  createDocumentUpload,
  getAllStudentDocuments,
  uploadDocumentFile,
  type ApiDocument,
} from "./documents";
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

describe("upload target from the create response", () => {
  const fetchMock = apiFetch as jest.Mock;
  const body = { documentName: "a.pdf", documentTypeId: "t1", mimeType: "application/pdf", sizeBytes: 1 };
  const signed = {
    "Content-Type": "application/pdf",
    "x-amz-server-side-encryption": "AES256",
  };
  const fields = { key: "k", Policy: "p", "X-Amz-Signature": "s", ...signed };

  afterEach(() => {
    fetchMock.mockReset();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it("prefers the presigned POST", async () => {
    fetchMock.mockResolvedValueOnce({
      document: { id: "d1" },
      upload: { url: "https://s3/bucket", fields },
      uploadUrl: "https://s3/put",
      uploadHeaders: signed,
    });

    await expect(createDocumentUpload(body)).resolves.toEqual({
      id: "d1",
      upload: { method: "POST", url: "https://s3/bucket", fields },
    });
  });

  it("falls back to the signed PUT for a backend without `upload`", async () => {
    fetchMock.mockResolvedValueOnce({ document: { id: "d1" }, uploadUrl: "https://s3/put", uploadHeaders: signed });

    await expect(createDocumentUpload(body)).resolves.toEqual({
      id: "d1",
      upload: { method: "PUT", url: "https://s3/put", headers: signed },
    });
  });

  it("does the same for the consultant/admin create", async () => {
    fetchMock.mockResolvedValueOnce({ document: { id: "d1" }, upload: { url: "https://s3/bucket", fields } });

    const result = await createDocumentForStudent({ ...body, studentId: "s1" });
    expect(result.upload).toEqual({ method: "POST", url: "https://s3/bucket", fields });
  });

  it("POSTs the file as multipart form data", async () => {
    const post = jest.fn().mockResolvedValue({ ok: true });
    (globalThis as { fetch?: unknown }).fetch = post;
    const file = new File(["%PDF"], "a.pdf", { type: "application/pdf" });

    await expect(
      uploadDocumentFile({ method: "POST", url: "https://s3/bucket", fields }, file)
    ).resolves.toEqual({ ok: true });
    const [url, init] = post.mock.calls[0];
    expect(url).toBe("https://s3/bucket");
    expect(init.method).toBe("POST");
    // No manual Content-Type: the browser sets the multipart boundary.
    expect(init.headers).toBeUndefined();
    const form = init.body as FormData;
    expect([...form.keys()]).toEqual([...Object.keys(fields), "file"]);
    expect((form.get("file") as File).name).toBe("a.pdf");
  });

  it("still sends the signed headers with a PUT", async () => {
    const put = jest.fn().mockResolvedValue({ ok: true });
    (globalThis as { fetch?: unknown }).fetch = put;
    const file = new File(["%PDF"], "a.pdf", { type: "application/pdf" });

    await expect(
      uploadDocumentFile({ method: "PUT", url: "https://s3/put", headers: signed }, file)
    ).resolves.toEqual({ ok: true });
    expect(put).toHaveBeenCalledWith("https://s3/put", { method: "PUT", headers: signed, body: file });
  });
});
