import {
  buildUploadFormData,
  classifyUploadFailure,
  toUploadTarget,
  uploadFailureKey,
  uploadToStorage,
} from "./upload";

const s3Error = (status: number, code: string) =>
  ({
    ok: false,
    status,
    text: () => Promise.resolve(`<?xml version="1.0"?><Error><Code>${code}</Code><Message>m</Message></Error>`),
  }) as unknown as Response;

afterEach(() => {
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe("buildUploadFormData", () => {
  it("appends every policy field first and the file last", () => {
    const fields = {
      key: "private/students/s1/documents/passport-1.pdf",
      "Content-Type": "application/pdf",
      "x-amz-server-side-encryption": "AES256",
      Policy: "eyJ9",
      "X-Amz-Signature": "abc",
    };
    const file = new File(["%PDF"], "passport.pdf", { type: "application/pdf" });

    const form = buildUploadFormData(fields, file, "passport.pdf");

    const entries = [...form.entries()];
    expect(entries.map(([name]) => name)).toEqual([...Object.keys(fields), "file"]);
    for (const [name, value] of Object.entries(fields)) {
      expect(form.get(name)).toBe(value);
    }
    const sent = entries.at(-1)![1] as File;
    expect(sent.name).toBe("passport.pdf");
    expect(sent.size).toBe(file.size);
  });
});

describe("toUploadTarget", () => {
  it("uses the PUT fallback headers when the backend sends none", () => {
    expect(toUploadTarget({ uploadUrl: "https://s3/put" }, { "Content-Type": "application/pdf" })).toEqual({
      method: "PUT",
      url: "https://s3/put",
      headers: { "Content-Type": "application/pdf" },
    });
  });
});

describe("classifyUploadFailure", () => {
  it.each([
    [400, "EntityTooLarge", "tooLarge"],
    [400, "EntityTooSmall", "tooLarge"],
    [403, "AccessDenied", "rejected"],
    [400, "InvalidArgument", "rejected"],
  ])("maps S3 %i %s to %s", async (status, code, reason) => {
    await expect(classifyUploadFailure(s3Error(status, code))).resolves.toBe(reason);
  });

  it("treats other statuses as a generic failure", async () => {
    await expect(classifyUploadFailure(s3Error(500, "InternalError"))).resolves.toBe("failed");
  });

  it("still classifies a 403 whose body cannot be read", async () => {
    const res = { ok: false, status: 403, text: () => Promise.reject(new Error("cors")) } as unknown as Response;
    await expect(classifyUploadFailure(res)).resolves.toBe("rejected");
  });
});

describe("uploadToStorage", () => {
  const target = { method: "POST" as const, url: "https://s3/bucket", fields: { key: "k" } };
  const file = new File(["x"], "a.pdf", { type: "application/pdf" });

  it("reports a too-large file with S3's status", async () => {
    (globalThis as { fetch?: unknown }).fetch = jest.fn().mockResolvedValue(s3Error(400, "EntityTooLarge"));

    await expect(uploadToStorage(target, file)).resolves.toEqual({ ok: false, reason: "tooLarge", status: 400 });
  });

  it("reports a network error as failed", async () => {
    (globalThis as { fetch?: unknown }).fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(uploadToStorage(target, file)).resolves.toEqual({ ok: false, reason: "failed", status: 0 });
  });
});

describe("uploadFailureKey", () => {
  it("points at the page's upload messages", () => {
    expect(uploadFailureKey("tooLarge")).toBe("upload.tooLarge");
    expect(uploadFailureKey("rejected")).toBe("upload.rejected");
    expect(uploadFailureKey("failed")).toBe("upload.uploadFailed");
  });
});
