import { apiFetch, ApiError, isRejectedUploadError, isStoredFileChangedError } from "./client";

const json = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as unknown as Response;

// Header names are case-insensitive; compare the normalized entries.
const headersOf = (init: RequestInit) => Object.fromEntries(new Headers(init.headers).entries());

let fetchMock: jest.Mock;

beforeEach(() => {
  fetchMock = jest.fn();
  (globalThis as { fetch?: unknown }).fetch = fetchMock;
});

afterEach(() => {
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe("apiFetch", () => {
  it("calls the same-origin path with cookies and a JSON content type", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "u1" }));

    await expect(apiFetch("/api/v1/me")).resolves.toEqual({ id: "u1" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${window.location.origin}/api/v1/me`);
    expect(init.credentials).toBe("include");
    expect(headersOf(init)).toEqual({ "content-type": "application/json" });
  });

  it("passes method and body through", async () => {
    fetchMock.mockResolvedValue(json(201, { ok: true }));

    await apiFetch("/api/v1/things", { method: "POST", body: '{"a":1}' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"a":1}');
  });

  it.each([
    ["a plain object", { "X-Request-Id": "r1" }],
    ["an array of tuples", [["X-Request-Id", "r1"]] as [string, string][]],
    ["a Headers instance", new Headers({ "X-Request-Id": "r1" })],
  ])("merges caller headers given as %s with the JSON default", async (_kind, headers) => {
    fetchMock.mockResolvedValue(json(200, {}));

    await apiFetch("/api/v1/me", { headers });

    const [, init] = fetchMock.mock.calls[0];
    expect(headersOf(init)).toEqual({
      "content-type": "application/json",
      "x-request-id": "r1",
    });
  });

  it.each([
    ["a plain object", { "Content-Type": "text/plain" }],
    ["an array of tuples", [["content-type", "text/plain"]] as [string, string][]],
    ["a Headers instance", new Headers({ "Content-Type": "text/plain" })],
  ])("keeps the caller's Content-Type given as %s", async (_kind, headers) => {
    fetchMock.mockResolvedValue(json(200, {}));

    await apiFetch("/api/v1/me", { headers });

    const [, init] = fetchMock.mock.calls[0];
    expect(headersOf(init)).toEqual({ "content-type": "text/plain" });
  });

  it("returns undefined for 204 No Content without reading the body", async () => {
    const res = { ok: true, status: 204, json: jest.fn() };
    fetchMock.mockResolvedValue(res);

    await expect(apiFetch("/api/v1/x", { method: "DELETE" })).resolves.toBeUndefined();
    expect(res.json).not.toHaveBeenCalled();
  });

  it("maps an error response to ApiError with the server message and issues", async () => {
    const issues = [{ path: ["email"], message: "Invalid" }];
    fetchMock.mockResolvedValue(json(422, { error: "Validation failed", issues }));

    const err = await apiFetch("/api/v1/me").catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ name: "ApiError", status: 422, message: "Validation failed", issues });
  });

  it("falls back to a generic message when the error body is not JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: () => Promise.reject(new SyntaxError("Unexpected token <")),
    });

    await expect(apiFetch("/api/v1/me")).rejects.toMatchObject({
      status: 502,
      message: "Request failed (502)",
      issues: undefined,
    });
  });

  it("lets a network failure propagate", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiFetch("/api/v1/me")).rejects.toThrow("Failed to fetch");
  });
});

describe("upload error helpers", () => {
  it("recognises a 409 as a changed stored file", () => {
    expect(isStoredFileChangedError(new ApiError(409, "upload again"))).toBe(true);
    expect(isStoredFileChangedError(new ApiError(422, "x"))).toBe(false);
    expect(isStoredFileChangedError(new Error("409"))).toBe(false);
  });

  it("recognises a 422 as a rejected upload", () => {
    expect(isRejectedUploadError(new ApiError(422, "upload again"))).toBe(true);
    expect(isRejectedUploadError(new ApiError(409, "x"))).toBe(false);
    expect(isRejectedUploadError(undefined)).toBe(false);
  });
});
